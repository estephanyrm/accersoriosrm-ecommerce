import { OrderStatus, PaymentMethod, PaymentStatus } from '@/generated/prisma/client';
import { STORE } from '@/config/store';
import { db } from '@/server/db';
import { env } from '@/server/env';
import { cancelOrder, invalidateOrderProducts } from '@/server/orders';

/**
 * Cancela pedidos sin pagar tras STORE.unpaidOrderHours y libera el inventario reservado.
 * No toca pedidos con comprobante subido (los revisa el equipo) ni con un pago en línea en curso.
 * Vercel Cron lo llama cada hora (vercel.json) con "Authorization: Bearer $CRON_SECRET".
 */
export async function GET(request: Request) {
  if (!env.CRON_SECRET || request.headers.get('authorization') !== `Bearer ${env.CRON_SECRET}`)
    return Response.json({ error: 'unauthorized' }, { status: 401 });

  const cutoff = new Date(Date.now() - STORE.unpaidOrderHours * 60 * 60 * 1000);
  const recentPayment = new Date(Date.now() - 60 * 60 * 1000);
  const expired = await db.order.findMany({
    where: {
      status: OrderStatus.PENDING_PAYMENT,
      createdAt: { lt: cutoff },
      paymentProofUrl: null,
      payments: { none: { method: PaymentMethod.WOMPI, status: PaymentStatus.PENDING, updatedAt: { gt: recentPayment } } },
    },
    select: { id: true },
    take: 200,
  });

  let cancelled = 0;
  for (const { id } of expired) {
    const ok = await db.$transaction(tx => cancelOrder(tx, id, `Cancelado automáticamente: sin pago en ${STORE.unpaidOrderHours} horas`));
    if (ok) {
      cancelled += 1;
      await invalidateOrderProducts(id);
    }
  }
  return Response.json({ ok: true, cancelled });
}
