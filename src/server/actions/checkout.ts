'use server';

import { headers } from 'next/headers';
import { PaymentMethod, PaymentStatus, OrderStatus } from '@/generated/prisma/client';
import { checkoutSchema, cartLineSchema, type CheckoutInput } from '@/lib/validation/checkout';
import { z } from 'zod';
import { buildQuote } from '../checkout/pricing';
import { db } from '../db';
import { sendOrderReceived } from '../email';
import { integrations } from '../env';
import { CheckoutError, createOrder, getOrderByToken, invalidateOrderProducts, newPaymentReference } from '../orders';
import { buildCheckoutUrl } from '../payments/wompi';
import { rateLimit } from '../rate-limit';
import { MANUAL_PAYMENT_INSTRUCTIONS, type ManualPaymentMethod } from '@/config/store';
import { getSession } from '../session';

const quoteInput = z.object({
  items: z.array(cartLineSchema).max(50),
  department: z.string().max(60).optional(),
  city: z.string().max(80).optional(),
  couponCode: z.string().trim().max(40).optional(),
  email: z.string().max(160).optional(),
});

export type CheckoutPrefill = Partial<Record<'email' | 'fullName' | 'phone' | 'documentId' | 'department' | 'city' | 'line1' | 'line2' | 'notes', string>>;

/**
 * Datos para autocompletar el checkout de una clienta con sesión: su correo y nombre, y del último
 * pedido el celular, la cédula y la dirección principal. Los datos de pedidos solo se entregan si el
 * correo está confirmado o la ficha ya es de esta cuenta (así nadie ve la dirección de otra persona
 * registrándose con su correo).
 */
export async function getCheckoutPrefill(): Promise<CheckoutPrefill | null> {
  const session = await getSession();
  if (!session) return null;
  const { user } = session;
  const prefill: CheckoutPrefill = { email: user.email, fullName: user.name };

  const customer = await db.customer.findFirst({
    where: user.emailVerified ? { OR: [{ userId: user.id }, { email: user.email.toLowerCase() }] } : { userId: user.id },
    select: {
      fullName: true,
      phone: true,
      documentId: true,
      addresses: { orderBy: [{ isDefault: 'desc' }, { updatedAt: 'desc' }], take: 1 },
    },
  });
  if (!customer) return prefill;

  const address = customer.addresses[0];
  return {
    ...prefill,
    fullName: address?.fullName || customer.fullName || user.name,
    phone: (address?.phone || customer.phone || '').replace(/^\+57/, ''),
    documentId: customer.documentId ?? '',
    department: address?.department ?? '',
    city: address?.city ?? '',
    line1: address?.line1 ?? '',
    line2: address?.line2 ?? '',
    notes: address?.notes ?? '',
  };
}

/** Cotización en vivo para el resumen del checkout */
export async function getCheckoutQuote(input: z.input<typeof quoteInput>) {
  const parsed = quoteInput.safeParse(input);
  if (!parsed.success) return null;
  const q = await buildQuote(parsed.data);
  return {
    lines: q.lines.map(l => ({ variantId: l.variantId, unitPrice: l.unitPrice, quantity: l.quantity, requested: l.requested, stock: l.stock })),
    unavailable: q.unavailable,
    subtotal: q.subtotal,
    discount: q.discount,
    shipping: q.shipping,
    shippingCost: q.shippingCost,
    coupon: q.coupon ? (q.coupon.ok ? { ok: true as const, code: q.coupon.code, label: q.coupon.label } : { ok: false as const, code: q.coupon.code, error: q.coupon.error }) : null,
    total: q.total,
  };
}
export type CheckoutQuote = NonNullable<Awaited<ReturnType<typeof getCheckoutQuote>>>;

export type PlaceOrderResult = { ok: true; redirectUrl: string } | { ok: false; error: string; fieldErrors?: Record<string, string> };

export async function placeOrder(input: CheckoutInput): Promise<PlaceOrderResult> {
  const ip = (await headers()).get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'local';
  if (!(await rateLimit(`checkout:${ip}`, 8, 10 * 60_000))) return { ok: false, error: 'Demasiados intentos. Espera unos minutos.' };

  const parsed = checkoutSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[issue.path.join('.')] ??= issue.message;
    return { ok: false, error: 'Revisa los datos marcados', fieldErrors };
  }
  if (parsed.data.paymentMethod === 'WOMPI' && !integrations.wompi)
    return { ok: false, error: 'El pago en línea no está disponible en este momento. Elige Nequi o Daviplata.' };
  const manual = MANUAL_PAYMENT_INSTRUCTIONS[parsed.data.paymentMethod as ManualPaymentMethod];
  if (manual && !manual.enabled) return { ok: false, error: `${manual.label} no está disponible. Elige otro método de pago.` };

  // Con sesión, el pedido va al correo de la cuenta (así aparece en "Mis pedidos")
  const session = await getSession();
  if (session) parsed.data.email = session.user.email.toLowerCase();

  try {
    const { order, payment } = await createOrder(parsed.data, session?.user.id);
    await invalidateOrderProducts(order.id);
    const details = await getOrderByToken(order.accessToken);
    if (details) await sendOrderReceived(details);

    if (order.paymentMethod === PaymentMethod.WOMPI) {
      return { ok: true, redirectUrl: wompiUrlFor(details!, payment.reference!) };
    }
    return { ok: true, redirectUrl: `/pedido/${order.accessToken}` };
  } catch (error) {
    if (error instanceof CheckoutError) return { ok: false, error: error.message };
    console.error('[checkout]', error);
    return { ok: false, error: 'No pudimos crear tu pedido. Inténtalo de nuevo en unos segundos.' };
  }
}

const wompiUrlFor = (order: NonNullable<Awaited<ReturnType<typeof getOrderByToken>>>, reference: string) =>
  buildCheckoutUrl({
    reference,
    amount: order.total,
    redirectPath: `/pedido/${order.accessToken}`,
    customer: {
      email: order.customer.email ?? '',
      fullName: order.shippingName ?? order.customer.fullName ?? '',
      phone: order.shippingPhone ?? '',
    },
    shipping: {
      line1: order.shippingLine1 ?? '',
      line2: order.shippingLine2,
      city: order.shippingCity ?? '',
      department: order.shippingDepartment ?? '',
      phone: order.shippingPhone ?? '',
      name: order.shippingName ?? '',
    },
  });

/** Genera un nuevo intento de pago con Wompi para un pedido pendiente */
export async function retryWompiPayment(token: string): Promise<PlaceOrderResult> {
  if (!integrations.wompi) return { ok: false, error: 'El pago en línea no está disponible.' };
  const order = await getOrderByToken(token);
  if (!order || order.status !== OrderStatus.PENDING_PAYMENT) return { ok: false, error: 'Este pedido ya no admite pagos.' };
  if (order.payments.some(p => p.status === PaymentStatus.APPROVED)) return { ok: false, error: 'Este pedido ya fue pagado.' };

  const reference = newPaymentReference(order.number);
  await db.$transaction([
    db.payment.create({ data: { orderId: order.id, method: PaymentMethod.WOMPI, amount: order.total, reference } }),
    db.order.update({ where: { id: order.id }, data: { paymentMethod: PaymentMethod.WOMPI } }),
  ]);
  return { ok: true, redirectUrl: wompiUrlFor(order, reference) };
}
