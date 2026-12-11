'use server';

import { z } from 'zod';
import { OrderStatus, PaymentStatus } from '@/generated/prisma/client';
import { ORDER_STATUS, ORDER_TRANSITIONS as NEXT } from '@/lib/labels';
import { db } from '../db';
import { sendOrderCancelled, sendOrderShipped, sendPaymentConfirmed } from '../email';
import { cancelOrder, getOrderByToken, invalidateOrderProducts, markOrderPaid } from '../orders';
import { assertStaff } from '../session';

export type ActionResult = { ok: true } | { ok: false; error: string };

const input = z.object({
  orderId: z.string().min(1),
  status: z.enum(OrderStatus),
  note: z.string().trim().max(500).optional(),
  carrier: z.string().trim().max(60).optional(),
  trackingNumber: z.string().trim().max(60).optional(),
  notifyCustomer: z.boolean().default(true),
});

export async function updateOrderStatus(raw: z.input<typeof input>): Promise<ActionResult> {
  const { user } = await assertStaff();
  const parsed = input.safeParse(raw);
  if (!parsed.success) return { ok: false, error: 'Datos inválidos' };
  const { orderId, status, note, carrier, trackingNumber, notifyCustomer } = parsed.data;

  const order = await db.order.findUnique({ where: { id: orderId } });
  if (!order) return { ok: false, error: 'Pedido no encontrado' };
  if (!NEXT[order.status].includes(status))
    return { ok: false, error: `No se puede pasar de "${ORDER_STATUS[order.status].label}" a "${ORDER_STATUS[status].label}"` };
  if (status === OrderStatus.SHIPPED && (!carrier || !trackingNumber))
    return { ok: false, error: 'Escribe la transportadora y el número de guía' };

  const label = note || undefined;
  if (status === OrderStatus.CANCELLED) {
    await db.$transaction(tx => cancelOrder(tx, orderId, label ?? `Cancelado por ${user.name}`, user.id));
    await invalidateOrderProducts(orderId);
  } else if (status === OrderStatus.PAID) {
    await db.$transaction(async tx => {
      await markOrderPaid(tx, orderId, label ?? `Pago confirmado manualmente por ${user.name}`, user.id);
      await tx.payment.updateMany({ where: { orderId, status: PaymentStatus.PENDING }, data: { status: PaymentStatus.APPROVED } });
    });
  } else {
    const now = new Date();
    await db.$transaction([
      db.order.update({
        where: { id: orderId, status: order.status },
        data: {
          status,
          ...(status === OrderStatus.SHIPPED && { carrier, trackingNumber, shippedAt: now }),
          ...(status === OrderStatus.DELIVERED && { deliveredAt: now }),
        },
      }),
      db.orderStatusHistory.create({
        data: {
          orderId,
          status,
          userId: user.id,
          note: label ?? (status === OrderStatus.SHIPPED ? `${carrier} · guía ${trackingNumber}` : undefined),
        },
      }),
    ]);
  }

  if (notifyCustomer) {
    const details = await getOrderByToken(order.accessToken);
    if (details) {
      if (status === OrderStatus.PAID) await sendPaymentConfirmed(details);
      if (status === OrderStatus.SHIPPED) await sendOrderShipped(details);
      if (status === OrderStatus.CANCELLED) await sendOrderCancelled(details);
    }
  }
  return { ok: true };
}

export async function updateInternalNote(orderId: string, note: string): Promise<ActionResult> {
  await assertStaff();
  const value = z.string().trim().max(2000).safeParse(note);
  if (!value.success) return { ok: false, error: 'Nota demasiado larga' };
  await db.order.update({ where: { id: orderId }, data: { internalNote: value.data || null } });
  return { ok: true };
}
