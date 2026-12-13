import 'server-only';
import { randomBytes } from 'node:crypto';
import { revalidateTag } from 'next/cache';
import {
  AcquisitionSource,
  InventoryReason,
  OrderStatus,
  PaymentStatus,
  type PaymentMethod,
  Prisma,
} from '@/generated/prisma/client';
import { toE164, type CheckoutData } from '@/lib/validation/checkout';
import { CACHE_TAGS } from './catalog';
import { buildQuote } from './checkout/pricing';
import { db } from './db';

export const orderLabel = (number: number) => `RM-${number}`;
export const newToken = (bytes = 24) => randomBytes(bytes).toString('base64url');
export const newPaymentReference = (orderNumber: number) => `${orderLabel(orderNumber)}-${randomBytes(4).toString('hex')}`;

export class CheckoutError extends Error {}

/**
 * Crea el pedido en una transacción: precios/stock desde la BD, descuento del inventario (reserva),
 * consumo del cupón y alta/actualización del cliente en el CRM.
 */
/** Choque entre transacciones simultáneas (Postgres 40001 / Prisma P2034): se puede reintentar sin riesgo */
const isWriteConflict = (error: unknown) => {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2034') return true;
  const text = String((error as { message?: string })?.message ?? '') + JSON.stringify((error as { meta?: unknown })?.meta ?? '');
  return /40001|could not serialize|write conflict|TransactionWriteConflict/i.test(text);
};

/**
 * userId: cuenta con sesión que hace la compra; su ficha de clienta queda unida a la cuenta.
 * Si varias clientas compran la misma pieza en el mismo instante, la base rechaza alguna transacción por
 * choque; se reintenta hasta 4 veces con una espera corta (el stock se vuelve a verificar en cada intento).
 */
export async function createOrder(data: CheckoutData, userId?: string) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await createOrderOnce(data, userId);
    } catch (error) {
      if (attempt >= 4 || !isWriteConflict(error)) throw error;
      await new Promise(resolve => setTimeout(resolve, 40 * attempt + Math.random() * 60));
    }
  }
}

async function createOrderOnce(data: CheckoutData, userId?: string) {
  return db.$transaction(
    async tx => {
      const quote = await buildQuote(
        { items: data.items, department: data.department, city: data.city, couponCode: data.couponCode, email: data.email },
        tx,
      );

      if (quote.unavailable.length || quote.lines.some(l => l.quantity < l.requested))
        throw new CheckoutError('Algunas piezas de tu bolsa ya no tienen stock suficiente. Revisa tu pedido.');
      if (!quote.lines.length) throw new CheckoutError('Tu bolsa está vacía');
      if (!quote.shipping) throw new CheckoutError('No tenemos cobertura de envío para esa ciudad');
      if (data.couponCode && quote.coupon && !quote.coupon.ok) throw new CheckoutError(quote.coupon.error);

      // Reserva de inventario con control de concurrencia (no permite stock negativo)
      for (const line of quote.lines) {
        const { count } = await tx.productVariant.updateMany({
          where: { id: line.variantId, stock: { gte: line.quantity } },
          data: { stock: { decrement: line.quantity } },
        });
        if (!count) throw new CheckoutError(`"${line.productName}" acaba de agotarse. Revisa tu pedido.`);
      }

      if (quote.coupon?.ok) {
        const coupon = await tx.coupon.findUniqueOrThrow({ where: { id: quote.coupon.id } });
        const { count } = await tx.coupon.updateMany({
          where: { id: coupon.id, ...(coupon.usageLimit != null && { usageCount: { lt: coupon.usageLimit } }) },
          data: { usageCount: { increment: 1 } },
        });
        if (!count) throw new CheckoutError('Este cupón alcanzó su límite de usos');
      }

      const now = new Date();
      const phone = toE164(data.phone);
      const customer = await tx.customer.upsert({
        where: { email: data.email },
        create: {
          email: data.email,
          fullName: data.fullName,
          phone,
          documentId: data.documentId || null,
          source: AcquisitionSource.WEB_CHECKOUT,
          acceptsMarketing: Boolean(data.acceptsMarketing),
          newsletterSubscribedAt: data.acceptsMarketing ? now : null,
          dataPolicyAcceptedAt: now,
        },
        update: {
          fullName: data.fullName,
          phone,
          documentId: data.documentId || undefined,
          dataPolicyAcceptedAt: now,
          ...(data.acceptsMarketing && { acceptsMarketing: true }),
        },
      });

      // Compra con sesión: une la ficha a la cuenta para que el pedido salga en "Mis pedidos"
      if (userId && !customer.userId && !(await tx.customer.count({ where: { userId } })))
        await tx.customer.update({ where: { id: customer.id }, data: { userId } });

      const address = { department: data.department, city: data.city, line1: data.line1, line2: data.line2 || null };
      const existingAddress = await tx.address.findFirst({ where: { customerId: customer.id, ...address } });
      if (!existingAddress) {
        const hasDefault = await tx.address.count({ where: { customerId: customer.id, isDefault: true } });
        await tx.address.create({
          data: { customerId: customer.id, fullName: data.fullName, phone, notes: data.notes || null, isDefault: !hasDefault, ...address },
        });
      }

      const order = await tx.order.create({
        data: {
          accessToken: newToken(),
          customerId: customer.id,
          paymentMethod: data.paymentMethod as PaymentMethod,
          subtotal: quote.subtotal,
          discount: quote.discount,
          shippingCost: quote.shippingCost,
          total: quote.total,
          couponId: quote.coupon?.ok ? quote.coupon.id : null,
          couponCode: quote.coupon?.ok ? quote.coupon.code : null,
          shippingName: data.fullName,
          shippingPhone: phone,
          shippingDepartment: data.department,
          shippingCity: data.city,
          shippingLine1: data.line1,
          shippingLine2: data.line2 || null,
          shippingNotes: data.notes || null,
          items: {
            create: quote.lines.map(l => ({
              productId: l.productId,
              variantId: l.variantId,
              productName: l.productName,
              variantName: l.variantName,
              sku: l.sku,
              imageUrl: l.image,
              unitPrice: l.unitPrice,
              unitCost: l.unitCost,
              quantity: l.quantity,
              total: l.total,
            })),
          },
          statusHistory: { create: { status: OrderStatus.PENDING_PAYMENT, note: 'Pedido creado en la tienda web' } },
        },
      });

      await tx.inventoryMovement.createMany({
        data: quote.lines.map(l => ({
          variantId: l.variantId,
          quantity: -l.quantity,
          reason: InventoryReason.SALE,
          orderId: order.id,
          note: `Pedido ${orderLabel(order.number)}`,
        })),
      });

      const payment = await tx.payment.create({
        data: {
          orderId: order.id,
          method: data.paymentMethod as PaymentMethod,
          amount: quote.total,
          reference: newPaymentReference(order.number),
        },
      });

      return { order, payment };
    },
    { isolationLevel: 'Serializable', timeout: 15_000 },
  );
}

type Tx = Prisma.TransactionClient;

/** Marca el pedido como pagado (idempotente) */
export async function markOrderPaid(tx: Tx, orderId: string, note: string, userId?: string) {
  const { count } = await tx.order.updateMany({
    where: { id: orderId, status: OrderStatus.PENDING_PAYMENT },
    data: { status: OrderStatus.PAID, paidAt: new Date() },
  });
  if (count) await tx.orderStatusHistory.create({ data: { orderId, status: OrderStatus.PAID, note, userId } });
  return count > 0;
}

/** Cancela el pedido y devuelve el inventario reservado (idempotente) */
export async function cancelOrder(tx: Tx, orderId: string, note: string, userId?: string) {
  const order = await tx.order.findUnique({ where: { id: orderId }, include: { items: true } });
  if (!order || order.status === OrderStatus.CANCELLED) return false;
  if (order.status !== OrderStatus.PENDING_PAYMENT && order.status !== OrderStatus.PAID) return false;

  const { count } = await tx.order.updateMany({
    where: { id: orderId, status: order.status },
    data: { status: OrderStatus.CANCELLED, cancelledAt: new Date() },
  });
  if (!count) return false;

  for (const item of order.items) {
    if (!item.variantId) continue;
    await tx.productVariant.update({ where: { id: item.variantId }, data: { stock: { increment: item.quantity } } });
    await tx.inventoryMovement.create({
      data: {
        variantId: item.variantId,
        quantity: item.quantity,
        reason: InventoryReason.CANCELLATION,
        orderId,
        userId,
        note: `Cancelación ${orderLabel(order.number)}`,
      },
    });
  }
  if (order.couponId) await tx.coupon.update({ where: { id: order.couponId }, data: { usageCount: { decrement: 1 } } });
  await tx.orderStatusHistory.create({ data: { orderId, status: OrderStatus.CANCELLED, note, userId } });
  return true;
}

/** Aplica el resultado de una transacción de la pasarela a su pago y pedido */
export async function applyGatewayResult(params: {
  reference: string;
  transactionId: string;
  status: PaymentStatus;
  amount: number;
  raw: unknown;
}) {
  return db.$transaction(async tx => {
    const payment = await tx.payment.findUnique({ where: { reference: params.reference }, include: { order: true } });
    if (!payment) return { ok: false as const, reason: 'payment-not-found' };
    if (payment.status === PaymentStatus.APPROVED) return { ok: true as const, order: payment.order, changed: false };

    if (params.status === PaymentStatus.APPROVED && params.amount !== payment.amount) {
      await tx.payment.update({
        where: { id: payment.id },
        data: { status: PaymentStatus.ERROR, providerRef: params.transactionId, raw: params.raw as Prisma.InputJsonValue },
      });
      console.error('[payments] monto no coincide', params.reference, params.amount, payment.amount);
      return { ok: false as const, reason: 'amount-mismatch' };
    }

    await tx.payment.update({
      where: { id: payment.id },
      data: { status: params.status, providerRef: params.transactionId, raw: params.raw as Prisma.InputJsonValue },
    });

    let changed = false;
    if (params.status === PaymentStatus.APPROVED) {
      changed = await markOrderPaid(tx, payment.orderId, `Pago aprobado por Wompi (${params.transactionId})`);
    }
    // Un rechazo no cancela el pedido: el cliente puede reintentar el pago desde la página del pedido.
    return { ok: true as const, order: payment.order, changed };
  });
}

export async function getOrderByToken(token: string) {
  return db.order.findUnique({
    where: { accessToken: token },
    include: {
      items: true,
      payments: { orderBy: { createdAt: 'desc' } },
      customer: { select: { email: true, fullName: true } },
    },
  });
}
export type OrderWithDetails = NonNullable<Awaited<ReturnType<typeof getOrderByToken>>>;

/** Refresca el stock mostrado en la tienda para los productos de un pedido */
export async function invalidateOrderProducts(orderId: string) {
  const items = await db.orderItem.findMany({ where: { orderId }, select: { product: { select: { slug: true } } } });
  for (const slug of new Set(items.map(i => i.product?.slug).filter(Boolean) as string[]))
    revalidateTag(CACHE_TAGS.product(slug), { expire: 0 });
  revalidateTag(CACHE_TAGS.catalog, 'max');
}
