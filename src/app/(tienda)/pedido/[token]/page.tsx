import { CheckCircle2, Clock, Package, PackageCheck, Truck, XCircle } from 'lucide-react';
import type { Metadata } from 'next';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { ReceiptUpload } from '@/components/checkout/ReceiptUpload';
import { RetryPayment } from '@/components/checkout/RetryPayment';
import { Skeleton } from '@/components/ui/skeleton';
import { MANUAL_PAYMENT_INSTRUCTIONS, STORE, type ManualPaymentMethod } from '@/config/store';
import { WHATSAPP_URL } from '@/constants/links';
import { OrderStatus, PaymentMethod, PaymentStatus } from '@/generated/prisma/client';
import { formatCOP, formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';
import { sendPaymentConfirmed } from '@/server/email';
import { integrations } from '@/server/env';
import { applyGatewayResult, getOrderByToken, orderLabel } from '@/server/orders';
import { fetchTransaction } from '@/server/payments/wompi';

export const metadata: Metadata = {
  title: 'Tu pedido',
  robots: { index: false, follow: false },
  // La dirección lleva la clave del pedido: que no viaje como página de origen al salir de aquí
  referrer: 'origin',
};

const STEPS = [
  { status: OrderStatus.PENDING_PAYMENT, label: 'Pedido recibido', icon: Clock },
  { status: OrderStatus.PAID, label: 'Pago confirmado', icon: CheckCircle2 },
  { status: OrderStatus.PREPARING, label: 'En preparación', icon: Package },
  { status: OrderStatus.SHIPPED, label: 'Enviado', icon: Truck },
  { status: OrderStatus.DELIVERED, label: 'Entregado', icon: PackageCheck },
] as const;

const StepNumber = ({ n }: { n: number }) => (
  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-rm-gold text-sm font-medium text-white" aria-hidden>
    {n}
  </span>
);

export default function OrderPage(props: PageProps<'/pedido/[token]'>) {
  return (
    <main className="container max-w-4xl flex-1 py-10 md:py-14">
      <Suspense fallback={<Skeleton className="h-[480px] rounded-2xl" />}>
        <OrderDetail {...props} />
      </Suspense>
    </main>
  );
}

async function OrderDetail({ params, searchParams }: PageProps<'/pedido/[token]'>) {
  const { token } = await params;
  const { id: transactionId } = await searchParams;
  let order = await getOrderByToken(token);
  if (!order) notFound();

  // Al volver de Wompi: si el webhook aún no llegó, consultamos la transacción directamente
  if (typeof transactionId === 'string' && order.status === OrderStatus.PENDING_PAYMENT) {
    const tx = await fetchTransaction(transactionId);
    if (tx && order.payments.some(p => p.reference === tx.reference) && tx.status in PaymentStatus) {
      const result = await applyGatewayResult({
        reference: tx.reference,
        transactionId: tx.id,
        status: tx.status as PaymentStatus,
        amount: Math.round(tx.amount_in_cents / 100),
        raw: tx,
      });
      order = (await getOrderByToken(token))!;
      if (result.ok && result.changed) await sendPaymentConfirmed(order);
    }
  }

  const isCancelled = order.status === OrderStatus.CANCELLED;
  const isPending = order.status === OrderStatus.PENDING_PAYMENT;
  const currentStep = STEPS.findIndex(s => s.status === order.status);
  const lastPayment = order.payments[0];
  const manual = order.paymentMethod in MANUAL_PAYMENT_INSTRUCTIONS ? MANUAL_PAYMENT_INSTRUCTIONS[order.paymentMethod as ManualPaymentMethod] : null;
  const firstName = order.shippingName?.split(' ')[0];

  return (
    <div className="space-y-8">
      <header className="text-center">
        <p className="tagline mb-2 text-xs text-rm-gold">Pedido {orderLabel(order.number)}</p>
        <h1 className="text-3xl md:text-4xl">
          {isCancelled
            ? 'Este pedido fue cancelado'
            : isPending
              ? `¡Gracias${firstName ? `, ${firstName}` : ''}! Recibimos tu pedido`
              : `¡Gracias${firstName ? `, ${firstName}` : ''}! Tu pago está confirmado`}
        </h1>
        <p className="mt-2 text-muted-foreground">
          Realizado el {formatDate(order.createdAt, { dateStyle: 'long', timeStyle: 'short' })} · Te enviamos los detalles a{' '}
          <strong className="text-foreground">{order.customer.email}</strong>.
        </p>
      </header>

      {!isCancelled && (
        <ol className="grid grid-cols-5 gap-1 sm:gap-2" aria-label="Estado del pedido">
          {STEPS.map((step, i) => {
            const done = i <= currentStep;
            return (
              <li key={step.status} className="flex flex-col items-center gap-2 text-center" aria-current={i === currentStep ? 'step' : undefined}>
                <span className={cn('grid size-8 place-items-center rounded-full border sm:size-10', done ? 'border-rm-gold bg-rm-gold text-white' : 'text-muted-foreground')}>
                  <step.icon className="size-4 sm:size-5" strokeWidth={1.5} />
                </span>
                <span className={cn('text-[0.65rem] leading-tight [overflow-wrap:anywhere] sm:text-xs', done ? 'font-medium' : 'text-muted-foreground')}>{step.label}</span>
              </li>
            );
          })}
        </ol>
      )}

      {isCancelled && (
        <p className="flex items-center justify-center gap-2 rounded-xl bg-destructive/10 p-4 text-destructive">
          <XCircle className="size-5" /> Si crees que es un error, escríbenos por WhatsApp.
        </p>
      )}

      {/* Pago pendiente */}
      {isPending && order.paymentMethod === PaymentMethod.WOMPI && (
        <section className="rounded-2xl border p-6 text-center">
          {lastPayment?.status === PaymentStatus.DECLINED || lastPayment?.status === PaymentStatus.ERROR || lastPayment?.status === PaymentStatus.VOIDED ? (
            <>
              <h2 className="text-xl">Tu pago no fue aprobado</h2>
              <p className="mt-2 text-muted-foreground">Tus piezas siguen reservadas. Puedes intentarlo de nuevo con otro medio de pago.</p>
            </>
          ) : (
            <>
              <h2 className="text-xl">Estamos esperando la confirmación de tu pago</h2>
              <p className="mt-2 text-muted-foreground">
                Si ya pagaste, la confirmación llega en unos minutos. Si no alcanzaste a pagar, puedes hacerlo ahora.
              </p>
            </>
          )}
          {integrations.wompi && (
            <div className="mt-5">
              <RetryPayment token={order.accessToken} label={lastPayment?.status === PaymentStatus.PENDING ? 'Pagar ahora' : 'Intentar de nuevo'} />
            </div>
          )}
        </section>
      )}

      {isPending && manual && (
        <section className="rounded-2xl border p-6">
          <h2 className="text-xl">Completa tu pago por {manual.label}</h2>
          {order.paymentProofUrl ? (
            <p className="mt-4 flex items-center gap-2 text-success">
              <CheckCircle2 className="size-5 shrink-0" /> Recibimos tu comprobante. Te avisaremos por correo cuando confirmemos el
              pago.
            </p>
          ) : (
            <>
              <p className="mt-2 text-muted-foreground">
                Tus piezas quedan reservadas hasta el{' '}
                <strong className="text-foreground">
                  {formatDate(new Date(new Date(order.createdAt).getTime() + STORE.unpaidOrderHours * 3_600_000), {
                    dateStyle: 'long',
                    timeStyle: 'short',
                  })}
                </strong>
                . Sigue estos pasos:
              </p>
              <ol className="mt-5 space-y-5">
                <li className="flex gap-3">
                  <StepNumber n={1} />
                  <div className="min-w-0 flex-1">
                    <p>
                      Abre {manual.label} y envía exactamente <strong>{formatCOP(order.total)}</strong> a:
                    </p>
                    <ul className="mt-2 space-y-1 rounded-xl bg-rm-sand/60 p-4 font-mono text-sm">
                      {manual.lines.map(line => (
                        <li key={line}>{line}</li>
                      ))}
                    </ul>
                  </div>
                </li>
                <li className="flex gap-3">
                  <StepNumber n={2} />
                  <p className="min-w-0 flex-1">
                    Si tu app te deja escribir un mensaje, pon tu número de pedido:{' '}
                    <strong className="font-mono">{orderLabel(order.number)}</strong>
                  </p>
                </li>
                <li className="flex gap-3">
                  <StepNumber n={3} />
                  <div className="min-w-0 flex-1 space-y-3">
                    <p>Toma un pantallazo del comprobante y súbelo aquí (foto o PDF, máximo 4 MB):</p>
                    <ReceiptUpload token={order.accessToken} />
                  </div>
                </li>
              </ol>
              {WHATSAPP_URL && (
                <p className="mt-5 border-t pt-4 text-sm text-muted-foreground">
                  ¿No pudiste subirlo?{' '}
                  <a
                    href={`${WHATSAPP_URL}?text=${encodeURIComponent(
                      `Hola, te envío el comprobante de pago del pedido ${orderLabel(order.number)} por ${formatCOP(order.total)}.`,
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-foreground underline underline-offset-4"
                  >
                    Envíanoslo por WhatsApp
                  </a>{' '}
                  con tu número de pedido.
                </p>
              )}
            </>
          )}
        </section>
      )}

      {order.status === OrderStatus.SHIPPED && order.trackingNumber && (
        <section className="rounded-2xl border p-6">
          <h2 className="text-xl">Tu pedido va en camino</h2>
          <p className="mt-2">
            Transportadora: <strong>{order.carrier}</strong> · Guía: <strong className="font-mono">{order.trackingNumber}</strong>
          </p>
        </section>
      )}

      <div className="grid gap-6 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section className="rounded-2xl bg-rm-sand/60 p-6">
          <h2 className="mb-4 text-xl">Resumen</h2>
          <ul className="space-y-4">
            {order.items.map(item => (
              <li key={item.id} className="flex gap-3 text-sm">
                <div className="relative size-16 shrink-0 overflow-hidden rounded-lg bg-white">
                  {item.imageUrl && <Image src={item.imageUrl} alt="" fill sizes="64px" className="object-cover" />}
                </div>
                <div className="flex-1">
                  <p className="font-medium">{item.productName}</p>
                  <p className="text-muted-foreground">
                    {item.variantName} · ×{item.quantity}
                  </p>
                </div>
                <p className="font-medium">{formatCOP(item.total)}</p>
              </li>
            ))}
          </ul>
          <dl className="mt-5 space-y-2 border-t border-rm-navy/10 pt-4 text-sm">
            <div className="flex justify-between">
              <dt>Subtotal</dt>
              <dd>{formatCOP(order.subtotal)}</dd>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between text-success">
                <dt>Descuento {order.couponCode && `(${order.couponCode})`}</dt>
                <dd>−{formatCOP(order.discount)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt>Envío</dt>
              <dd>{order.shippingCost ? formatCOP(order.shippingCost) : 'Gratis'}</dd>
            </div>
            <div className="flex justify-between border-t border-rm-navy/10 pt-3 text-base font-semibold">
              <dt>Total</dt>
              <dd>{formatCOP(order.total)}</dd>
            </div>
          </dl>
        </section>
        <section className="rounded-2xl border p-6 text-sm">
          <h2 className="mb-4 text-xl">Entrega</h2>
          <address className="space-y-1 not-italic">
            <p className="font-medium">{order.shippingName}</p>
            <p>{order.shippingLine1}</p>
            {order.shippingLine2 && <p>{order.shippingLine2}</p>}
            <p>
              {order.shippingCity}, {order.shippingDepartment}
            </p>
            <p>{order.shippingPhone}</p>
          </address>
          {order.shippingNotes && <p className="mt-3 text-muted-foreground">“{order.shippingNotes}”</p>}
        </section>
      </div>
    </div>
  );
}
