import { ArrowLeft, ExternalLink, FileText } from 'lucide-react';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { OrderActions } from '@/components/admin/OrderActions';
import { PageHeader, StatusBadge } from '@/components/admin/PageHeader';
import { formatCOP, formatDate } from '@/lib/format';
import { ORDER_STATUS, PAYMENT_METHOD, PAYMENT_STATUS, SALES_CHANNEL } from '@/lib/labels';
import { db } from '@/server/db';
import { orderLabel } from '@/server/orders';
import { requireStaff } from '@/server/session';

export const metadata: Metadata = { title: 'Pedido' };

export default async function OrderDetailPage({ params }: PageProps<'/admin/pedidos/[id]'>) {
  const { id } = await params;
  await requireStaff(undefined, `/admin/pedidos/${id}`);
  const order = await db.order.findUnique({
    where: { id },
    include: {
      items: true,
      payments: { orderBy: { createdAt: 'desc' } },
      statusHistory: { orderBy: { createdAt: 'desc' }, include: { user: { select: { name: true } } } },
      customer: { include: { _count: { select: { orders: true } } } },
      createdBy: { select: { name: true } },
    },
  });
  if (!order) notFound();

  const whatsapp = order.shippingPhone?.replace(/\D/g, '');
  const proofIsPdf = order.paymentProofUrl?.toLowerCase().endsWith('.pdf');

  return (
    <>
      <PageHeader
        title={`Pedido ${orderLabel(order.number)}`}
        description={`${formatDate(order.createdAt, { dateStyle: 'long', timeStyle: 'short' })} · ${SALES_CHANNEL[order.channel]}${order.createdBy ? ` · registrado por ${order.createdBy.name}` : ''}`}
        actions={
          <>
            <StatusBadge {...ORDER_STATUS[order.status]} />
            <Link href="/admin/pedidos" className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
              <ArrowLeft className="size-4" /> Pedidos
            </Link>
          </>
        }
      />
      <div className="grid gap-6 p-6 lg:p-10 xl:grid-cols-[minmax(0,2fr)_minmax(320px,1fr)]">
        <div className="space-y-6">
          <section className="rounded-xl border bg-white">
            <h2 className="border-b px-5 py-4 text-lg">Productos</h2>
            <ul className="divide-y">
              {order.items.map(item => (
                <li key={item.id} className="flex items-center gap-4 px-5 py-3 text-sm">
                  <div className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-rm-sand">
                    {item.imageUrl && <Image src={item.imageUrl} alt="" fill sizes="56px" className="object-cover" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{item.productName}</p>
                    <p className="text-xs text-muted-foreground">
                      {[item.variantName, item.sku && `SKU ${item.sku}`].filter(Boolean).join(' · ') || 'Fuera del catálogo'}
                    </p>
                  </div>
                  <span className="text-muted-foreground">
                    {formatCOP(item.unitPrice)} × {item.quantity}
                  </span>
                  <span className="w-24 text-right font-medium">{formatCOP(item.total)}</span>
                </li>
              ))}
            </ul>
            <dl className="space-y-1.5 border-t px-5 py-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Subtotal</dt>
                <dd>{formatCOP(order.subtotal)}</dd>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Descuento {order.couponCode && `(${order.couponCode})`}</dt>
                  <dd>−{formatCOP(order.discount)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Envío</dt>
                <dd>{order.shippingCost ? formatCOP(order.shippingCost) : 'Gratis'}</dd>
              </div>
              <div className="flex justify-between pt-1 text-base font-semibold">
                <dt>Total</dt>
                <dd>{formatCOP(order.total)}</dd>
              </div>
            </dl>
          </section>

          <section className="rounded-xl border bg-white">
            <h2 className="border-b px-5 py-4 text-lg">Pagos</h2>
            <div className="space-y-4 px-5 py-4 text-sm">
              <p>
                Método: <strong>{PAYMENT_METHOD[order.paymentMethod]}</strong>
              </p>
              {order.paymentProofUrl && (
                <div className="space-y-2">
                  <p className="font-medium">Comprobante del cliente</p>
                  <a href={order.paymentProofUrl} target="_blank" rel="noreferrer" className="group relative block w-fit">
                    {proofIsPdf ? (
                      <span className="flex items-center gap-2 rounded-lg border px-4 py-3">
                        <FileText className="size-5" /> Ver PDF <ExternalLink className="size-3" />
                      </span>
                    ) : (
                      <Image
                        src={order.paymentProofUrl}
                        alt="Comprobante de pago"
                        width={240}
                        height={320}
                        className="max-h-80 w-auto rounded-lg border object-contain"
                        unoptimized
                      />
                    )}
                  </a>
                </div>
              )}
              {order.payments.length > 0 && (
                <ul className="divide-y rounded-lg border">
                  {order.payments.map(p => (
                    <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-3 py-2">
                      <span className="font-mono text-xs">{p.reference ?? p.id}</span>
                      <span>{PAYMENT_STATUS[p.status]}</span>
                      {p.providerRef && <span className="text-xs text-muted-foreground">Tx {p.providerRef}</span>}
                      <span className="ml-auto">{formatCOP(p.amount)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          <section className="rounded-xl border bg-white">
            <h2 className="border-b px-5 py-4 text-lg">Historial</h2>
            <ol className="space-y-4 px-5 py-4 text-sm">
              {order.statusHistory.map(h => (
                <li key={h.id} className="flex gap-3">
                  <span className="mt-1.5 size-2 shrink-0 rounded-full bg-rm-gold" />
                  <div>
                    <p>
                      <strong>{ORDER_STATUS[h.status].label}</strong>
                      {h.note && <span className="text-muted-foreground"> · {h.note}</span>}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatDate(h.createdAt, { dateStyle: 'medium', timeStyle: 'short' })}
                      {h.user && ` · ${h.user.name}`}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <aside className="space-y-6">
          <section className="rounded-xl border bg-white p-5">
            <h2 className="mb-4 text-lg">Gestionar</h2>
            <OrderActions orderId={order.id} status={order.status} hasProof={Boolean(order.paymentProofUrl)} internalNote={order.internalNote} />
          </section>

          <section className="space-y-1 rounded-xl border bg-white p-5 text-sm">
            <h2 className="mb-3 text-lg">Cliente</h2>
            <Link href={`/admin/clientas/${order.customer.id}`} className="font-medium hover:underline">
              {order.customer.fullName ?? order.shippingName ?? 'Ver ficha'}
            </Link>
            <p>{order.customer.email}</p>
            {order.shippingPhone && (
              <p>
                {order.shippingPhone}{' '}
                {whatsapp && (
                  <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noreferrer" className="text-emerald-700 underline">
                    WhatsApp
                  </a>
                )}
              </p>
            )}
            {order.customer.documentId && <p className="text-muted-foreground">C.C. {order.customer.documentId}</p>}
            <p className="pt-2 text-xs text-muted-foreground">{order.customer._count.orders} {order.customer._count.orders === 1 ? 'pedido' : 'pedidos'} en total</p>
          </section>

          <section className="rounded-xl border bg-white p-5 text-sm">
            <h2 className="mb-3 text-lg">Envío</h2>
            {order.shippingLine1 ? (
              <address className="space-y-0.5 not-italic">
                <p className="font-medium">{order.shippingName}</p>
                <p>{order.shippingLine1}</p>
                {order.shippingLine2 && <p>{order.shippingLine2}</p>}
                <p>{[order.shippingCity, order.shippingDepartment].filter(Boolean).join(', ')}</p>
              </address>
            ) : (
              <p className="text-muted-foreground">
                {order.channel === 'WEB' ? 'Sin dirección registrada.' : `Venta por ${SALES_CHANNEL[order.channel]}, sin dirección de envío.`}
                {order.shippingCity && ` Ciudad: ${order.shippingCity}.`}
              </p>
            )}
            {order.shippingNotes && <p className="mt-2 rounded-lg bg-rm-cream p-2 text-muted-foreground">“{order.shippingNotes}”</p>}
            {order.trackingNumber && (
              <p className="mt-3">
                {order.carrier} · guía <strong className="font-mono">{order.trackingNumber}</strong>
              </p>
            )}
          </section>
        </aside>
      </div>
    </>
  );
}
