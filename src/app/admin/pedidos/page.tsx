import { FileCheck2, Plus, Search } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, StatusBadge } from '@/components/admin/PageHeader';
import { OrderStatus, type Prisma } from '@/generated/prisma/client';
import { formatCOP, formatDate } from '@/lib/format';
import { ORDER_STATUS, PAYMENT_METHOD, SALES_CHANNEL } from '@/lib/labels';
import { cn } from '@/lib/utils';
import { ORDERS_TO_FULFIL, ORDERS_WITH_RECEIPT } from '@/server/admin-orders-view';
import { db } from '@/server/db';
import { orderLabel } from '@/server/orders';
import { requireStaff } from '@/server/session';

export const metadata: Metadata = { title: 'Pedidos' };

const PAGE_SIZE = 25;
/** Lo que el equipo tiene pendiente por hacer */
const TODO = {
  comprobantes: { label: 'Comprobantes por revisar', where: ORDERS_WITH_RECEIPT },
  despachar: { label: 'Por preparar y enviar', where: ORDERS_TO_FULFIL },
} as const;
type Todo = keyof typeof TODO;
const TABS: { value?: OrderStatus; label: string }[] = [
  { label: 'Todos' },
  ...Object.values(OrderStatus).map(s => ({ value: s, label: ORDER_STATUS[s].label })),
];

export default async function OrdersPage({ searchParams }: PageProps<'/admin/pedidos'>) {
  await requireStaff(undefined, '/admin/pedidos');
  const sp = await searchParams;
  const todo = typeof sp.ver === 'string' && Object.hasOwn(TODO, sp.ver) ? (sp.ver as Todo) : undefined;
  const status = !todo && Object.values(OrderStatus).includes(sp.estado as OrderStatus) ? (sp.estado as OrderStatus) : undefined;
  const q = typeof sp.q === 'string' ? sp.q.trim().slice(0, 80) : '';
  const page = Math.max(1, Number(sp.pagina) || 1);

  const number = Number(q.replace(/^rm-?/i, ''));
  const where: Prisma.OrderWhereInput = {
    ...(todo ? TODO[todo].where : status && { status }),
    ...(q && {
      OR: [
        ...(Number.isInteger(number) && number > 0 ? [{ number }] : []),
        { shippingName: { contains: q, mode: 'insensitive' as const } },
        { shippingPhone: { contains: q.replace(/\s/g, '') } },
        { customer: { email: { contains: q, mode: 'insensitive' as const } } },
        { trackingNumber: { contains: q } },
      ],
    }),
  };

  const [orders, total, counts, receipts, toFulfil] = await Promise.all([
    db.order.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { customer: { select: { email: true, fullName: true } }, _count: { select: { items: true } } },
    }),
    db.order.count({ where }),
    db.order.groupBy({ by: ['status'], _count: true }),
    db.order.count({ where: ORDERS_WITH_RECEIPT }),
    db.order.count({ where: ORDERS_TO_FULFIL }),
  ]);
  const todoCount: Record<Todo, number> = { comprobantes: receipts, despachar: toFulfil };
  const countOf = (s?: OrderStatus) => (s ? (counts.find(c => c.status === s)?._count ?? 0) : counts.reduce((a, c) => a + c._count, 0));
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const href = (params: Record<string, string | number | undefined>) => {
    const next = new URLSearchParams();
    const merged = { ver: todo, estado: status, q: q || undefined, pagina: undefined, ...params };
    for (const [k, v] of Object.entries(merged)) if (v !== undefined && v !== '') next.set(k, String(v));
    const s = next.toString();
    return `/admin/pedidos${s ? `?${s}` : ''}`;
  };

  return (
    <>
      <PageHeader
        title="Pedidos"
        description="Gestiona pagos, preparación y despachos."
        actions={
          <Link href="/admin/pedidos/nueva-venta" className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-rm-navy px-3 text-sm font-medium text-white hover:bg-rm-ink">
            <Plus className="size-4" /> Nueva venta
          </Link>
        }
      />
      <div className="space-y-5 p-6 lg:p-10">
        <div className="flex flex-wrap items-center gap-3">
          <nav aria-label="Filtrar por estado" className="flex flex-wrap gap-1.5">
            {(Object.keys(TODO) as Todo[]).filter(t => todoCount[t] > 0 || t === todo).map(t => (
              <Link
                key={t}
                href={href({ ver: t, estado: undefined })}
                aria-current={todo === t ? 'page' : undefined}
                className={cn(
                  'rounded-full border px-3 py-1.5 text-sm font-medium transition-colors',
                  todo === t ? 'border-rm-gold bg-rm-gold text-rm-ink' : 'border-rm-gold bg-rm-gold/10 hover:bg-rm-gold/20',
                )}
              >
                {TODO[t].label} <span className="ml-1 opacity-70">{todoCount[t]}</span>
              </Link>
            ))}
            {TABS.map(t => (
              <Link
                key={t.label}
                href={href({ ver: undefined, estado: t.value })}
                aria-current={!todo && status === t.value ? 'page' : undefined}
                className={cn(
                  'rounded-full border px-3 py-1.5 text-sm transition-colors',
                  !todo && status === t.value ? 'border-rm-navy bg-rm-navy text-white' : 'bg-white hover:border-rm-navy/40',
                )}
              >
                {t.label} <span className="ml-1 opacity-60">{countOf(t.value)}</span>
              </Link>
            ))}
          </nav>
          <form className="relative ml-auto w-full sm:w-72" action="/admin/pedidos">
            {todo && <input type="hidden" name="ver" value={todo} />}
            {status && <input type="hidden" name="estado" value={status} />}
            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              name="q"
              defaultValue={q}
              placeholder="N.º, nombre, correo, celular o guía"
              aria-label="Buscar pedidos"
              className="h-10 w-full rounded-lg border bg-white pr-3 pl-9 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
            />
          </form>
        </div>

        <div className="overflow-x-auto rounded-xl border bg-white">
          <table className="w-full text-sm max-sm:[&_td]:px-2 max-sm:[&_th]:px-2">
            <thead className="border-b bg-rm-cream/60 text-left text-xs tracking-wide text-muted-foreground uppercase">
              <tr>
                <th className="px-4 py-3 font-medium">Pedido</th>
                <th className="px-4 py-3 font-medium max-xl:hidden">Fecha</th>
                <th className="px-4 py-3 font-medium">Cliente</th>
                <th className="px-4 py-3 font-medium max-xl:hidden">Destino</th>
                <th className="px-4 py-3 font-medium max-md:hidden">Pago</th>
                <th className="px-4 py-3 font-medium">Estado</th>
                <th className="px-3 py-3 text-right font-medium max-sm:hidden sm:px-4">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {orders.map(o => (
                <tr key={o.id} className="group relative hover:bg-rm-cream/50">
                  <td className="px-4 py-3 font-medium whitespace-nowrap">
                    <Link href={`/admin/pedidos/${o.id}`} className="after:absolute after:inset-0">
                      {orderLabel(o.number)}
                    </Link>
                    <span className="block text-xs font-normal text-muted-foreground">{SALES_CHANNEL[o.channel]}</span>
                    <span className="block text-xs font-normal text-muted-foreground xl:hidden">{formatDate(o.createdAt)}</span>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-muted-foreground max-xl:hidden">{formatDate(o.createdAt, { dateStyle: 'medium', timeStyle: 'short' })}</td>
                  <td className="px-4 py-3">
                    <span className="block max-w-20 truncate sm:max-w-48">{o.shippingName ?? o.customer.fullName}</span>
                    <span className="block max-w-48 truncate text-xs text-muted-foreground max-sm:hidden">{o.customer.email}</span>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground max-xl:hidden">{o.shippingCity}</td>
                  <td className="px-4 py-3 whitespace-nowrap max-md:hidden">
                    {PAYMENT_METHOD[o.paymentMethod]}
                    {o.status === OrderStatus.PENDING_PAYMENT && o.paymentProofUrl && (
                      <span className="mt-0.5 flex items-center gap-1 text-xs text-emerald-700">
                        <FileCheck2 className="size-3" /> Comprobante
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge {...ORDER_STATUS[o.status]} />
                    <span className="mt-1 block font-medium sm:hidden">{formatCOP(o.total)}</span>
                  </td>
                  <td className="px-4 py-3 text-right font-medium whitespace-nowrap max-sm:hidden">{formatCOP(o.total)}</td>
                </tr>
              ))}
              {orders.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-muted-foreground">
                    No hay pedidos con estos filtros.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {pages > 1 && (
          <nav aria-label="Paginación" className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">
              Página {page} de {pages} · {total} pedidos
            </span>
            <div className="flex gap-2">
              {page > 1 && (
                <Link href={href({ pagina: page - 1 })} className="rounded-lg border bg-white px-3 py-1.5">
                  Anterior
                </Link>
              )}
              {page < pages && (
                <Link href={href({ pagina: page + 1 })} className="rounded-lg border bg-white px-3 py-1.5">
                  Siguiente
                </Link>
              )}
            </div>
          </nav>
        )}
      </div>
    </>
  );
}
