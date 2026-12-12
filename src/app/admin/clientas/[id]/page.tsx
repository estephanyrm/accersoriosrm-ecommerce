import { MessageCircle } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CustomerNotes } from '@/components/admin/CustomerNotes';
import { PageHeader, StatusBadge } from '@/components/admin/PageHeader';
import { formatCOP, formatDate } from '@/lib/format';
import { ACQUISITION_SOURCE, ORDER_STATUS, SALES_CHANNEL } from '@/lib/labels';
import { db } from '@/server/db';
import { SOLD_STATUSES } from '@/server/finance';
import { orderLabel } from '@/server/orders';
import { requireStaff } from '@/server/session';

export const metadata: Metadata = { title: 'Clienta' };

const Stat = ({ label, value }: { label: string; value: string }) => (
  <div className="rounded-xl border bg-white p-4">
    <p className="text-xs text-muted-foreground">{label}</p>
    <p className="mt-1 font-heading text-2xl tabular-nums">{value}</p>
  </div>
);

export default async function CustomerPage({ params }: PageProps<'/admin/clientas/[id]'>) {
  const { id } = await params;
  await requireStaff(undefined, `/admin/clientas/${id}`);
  const customer = await db.customer.findUnique({
    where: { id },
    include: {
      user: { select: { createdAt: true, emailVerified: true } },
      addresses: { orderBy: [{ isDefault: 'desc' }, { updatedAt: 'desc' }] },
      orders: { orderBy: { createdAt: 'desc' }, take: 100, include: { _count: { select: { items: true } } } },
    },
  });
  if (!customer) notFound();

  const sold = customer.orders.filter(o => SOLD_STATUSES.includes(o.status));
  const spent = sold.reduce((a, o) => a + o.total, 0);
  const whatsapp = customer.phone?.replace(/\D/g, '');
  const name = customer.fullName ?? 'Clienta sin nombre';

  return (
    <>
      <PageHeader
        title={name}
        description={`Registrada el ${formatDate(customer.createdAt)} · llegó por ${ACQUISITION_SOURCE[customer.source].toLowerCase()}`}
        back={{ href: '/admin/clientas', label: 'Volver a clientas' }}
        actions={
          whatsapp && (
            <a
              href={`https://wa.me/${whatsapp}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-rm-navy px-3 text-sm font-medium text-white hover:bg-rm-ink"
            >
              <MessageCircle className="size-4" /> Escribir por WhatsApp
            </a>
          )
        }
      />
      <div className="grid gap-6 p-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:p-10">
        <div className="min-w-0 space-y-6">
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat label="Compras" value={String(sold.length)} />
            <Stat label="Total comprado" value={formatCOP(spent)} />
            <Stat label="Compra promedio" value={sold.length ? formatCOP(Math.round(spent / sold.length)) : '—'} />
          </div>

          <section className="overflow-x-auto rounded-xl border bg-white">
            <h2 className="border-b px-4 py-3 font-heading text-lg">Pedidos</h2>
            <table className="w-full text-sm">
              <tbody className="divide-y">
                {customer.orders.map(o => (
                  <tr key={o.id} className="relative hover:bg-rm-cream/40">
                    <td className="px-4 py-3">
                      <Link href={`/admin/pedidos/${o.id}`} className="font-medium after:absolute after:inset-0 hover:underline">
                        {orderLabel(o.number)}
                      </Link>
                      <span className="block text-xs text-muted-foreground">
                        {SALES_CHANNEL[o.channel]} · {o._count.items} {o._count.items === 1 ? 'pieza' : 'piezas'}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{formatDate(o.createdAt)}</td>
                    <td className="px-4 py-3">
                      <StatusBadge {...ORDER_STATUS[o.status]} />
                    </td>
                    <td className="px-4 py-3 text-right font-medium tabular-nums">{formatCOP(o.total)}</td>
                  </tr>
                ))}
                {customer.orders.length === 0 && (
                  <tr>
                    <td className="px-4 py-10 text-center text-muted-foreground">Todavía no ha hecho pedidos.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </section>

          {customer.addresses.length > 0 && (
            <section className="rounded-xl border bg-white p-4">
              <h2 className="font-heading text-lg">Direcciones guardadas</h2>
              <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                {customer.addresses.map(a => (
                  <li key={a.id} className="rounded-lg bg-rm-cream/60 p-3 text-sm">
                    <p className="font-medium">
                      {a.label ?? a.fullName} {a.isDefault && <span className="text-xs font-normal text-muted-foreground">· principal</span>}
                    </p>
                    <p>{[a.line1, a.line2].filter(Boolean).join(', ')}</p>
                    <p className="text-muted-foreground">
                      {a.city}, {a.department} · {a.phone}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <aside className="space-y-4">
          <section className="space-y-2 rounded-xl border bg-white p-4 text-sm">
            <h2 className="font-heading text-lg">Datos</h2>
            <dl className="space-y-2">
              {[
                ['Correo', customer.email],
                ['Celular', customer.phone],
                ['Documento', customer.documentId],
                ['Cumpleaños', customer.birthday && formatDate(customer.birthday, { timeZone: 'UTC', day: 'numeric', month: 'long' })],
                ['Cuenta en la tienda', customer.user ? `Sí, desde ${formatDate(customer.user.createdAt)}` : 'No'],
                ['Aceptó la política de datos', customer.dataPolicyAcceptedAt ? formatDate(customer.dataPolicyAcceptedAt) : 'Sin registro'],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt className="text-xs text-muted-foreground">{label}</dt>
                  <dd className="break-words">{value || '—'}</dd>
                </div>
              ))}
            </dl>
          </section>
          <section className="rounded-xl border bg-white p-4">
            <CustomerNotes id={customer.id} notes={customer.notes ?? ''} acceptsMarketing={customer.acceptsMarketing} />
          </section>
        </aside>
      </div>
    </>
  );
}
