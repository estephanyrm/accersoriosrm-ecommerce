import { Download, Search } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { EmptyRow } from '@/components/admin/fields';
import { tableHeadClass, thClass } from '@/components/admin/table-styles';
import { PageHeader, StatusBadge } from '@/components/admin/PageHeader';
import { type Prisma, Role } from '@/generated/prisma/client';
import { formatCOP, formatDate } from '@/lib/format';
import { ACQUISITION_SOURCE } from '@/lib/labels';
import { cn } from '@/lib/utils';
import { db } from '@/server/db';
import { SOLD_STATUSES } from '@/server/finance';
import { requireStaff } from '@/server/session';

export const metadata: Metadata = { title: 'Clientas' };

const PAGE_SIZE = 25;
const EXPORT_HREF = `/admin/clientas/exportar`;
const FILTERS = [
  { value: undefined, label: 'Todas' },
  { value: 'compradoras', label: 'Con compras' },
  { value: 'promociones', label: 'Aceptan promociones' },
  { value: 'cuenta', label: 'Con cuenta en la tienda' },
] as const;
type Filter = (typeof FILTERS)[number]['value'];

export default async function CustomersPage({ searchParams }: PageProps<'/admin/clientas'>) {
  const { user } = await requireStaff(undefined, '/admin/clientas');
  const sp = await searchParams;
  const q = typeof sp.q === 'string' ? sp.q.trim().slice(0, 80) : '';
  const filter = FILTERS.some(f => f.value === sp.filtro) ? (sp.filtro as Filter) : undefined;
  const page = Math.max(1, Number(sp.pagina) || 1);
  const digits = q.replace(/\D/g, '');

  const where: Prisma.CustomerWhereInput = {
    ...(filter === 'compradoras' && { orders: { some: { status: { in: SOLD_STATUSES } } } }),
    ...(filter === 'promociones' && { acceptsMarketing: true }),
    ...(filter === 'cuenta' && { userId: { not: null } }),
    ...(q && {
      OR: [
        { fullName: { contains: q, mode: 'insensitive' as const } },
        { email: { contains: q, mode: 'insensitive' as const } },
        ...(digits.length >= 4 ? [{ phone: { contains: digits } }, { documentId: { contains: digits } }] : []),
      ],
    }),
  };

  const [customers, total, totals] = await Promise.all([
    db.customer.findMany({ where, orderBy: { createdAt: 'desc' }, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE }),
    db.customer.count({ where }),
    db.customer.count(),
  ]);
  const stats = customers.length
    ? await db.order.groupBy({
        by: ['customerId'],
        where: { customerId: { in: customers.map(c => c.id) }, status: { in: SOLD_STATUSES } },
        _sum: { total: true },
        _count: true,
        _max: { createdAt: true },
      })
    : [];
  const statsBy = new Map(stats.map(s => [s.customerId, s]));
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const href = (params: Record<string, string | number | undefined>) => {
    const next = new URLSearchParams();
    const merged = { filtro: filter, q: q || undefined, pagina: undefined, ...params };
    for (const [k, v] of Object.entries(merged)) if (v !== undefined && v !== '') next.set(k, String(v));
    const s = next.toString();
    return `/admin/clientas${s ? `?${s}` : ''}`;
  };

  return (
    <>
      <PageHeader
        title="Clientas"
        description={`${totals} ${totals === 1 ? 'persona registrada' : 'personas registradas'} entre compras, cuentas y suscripciones.`}
        actions={
          user.role === Role.SUPER_ADMIN && (
            <a href={EXPORT_HREF} download className="inline-flex h-9 items-center gap-1.5 rounded-lg border bg-white px-3 text-sm font-medium hover:bg-rm-cream">
              <Download className="size-4" /> Descargar Excel
            </a>
          )
        }
      />
      <div className="space-y-5 p-6 lg:p-10">
        <div className="flex flex-wrap items-center gap-3">
          <nav aria-label="Filtrar clientas" className="flex flex-wrap gap-1.5">
            {FILTERS.map(f => (
              <Link
                key={f.label}
                href={href({ filtro: f.value })}
                aria-current={filter === f.value ? 'page' : undefined}
                className={cn(
                  'rounded-full border px-3 py-1.5 text-sm transition-colors',
                  filter === f.value ? 'border-rm-navy bg-rm-navy text-white' : 'bg-white hover:border-rm-navy/40',
                )}
              >
                {f.label}
              </Link>
            ))}
          </nav>
          <form className="ml-auto flex items-center gap-2" role="search">
            {filter && <input type="hidden" name="filtro" value={filter} />}
            <label className="flex h-10 items-center gap-2 rounded-lg border bg-white px-3 text-sm focus-within:ring-3 focus-within:ring-ring/50">
              <Search className="size-4 text-muted-foreground" />
              <input name="q" defaultValue={q} placeholder="Nombre, correo o celular" aria-label="Buscar clientas" className="w-56 bg-transparent outline-none" />
            </label>
          </form>
        </div>

        <div className="overflow-x-auto rounded-xl border bg-white">
          <table className="w-full text-sm">
            <thead className={tableHeadClass}>
              <tr>
                <th className={thClass}>Clienta</th>
                <th className={thClass}>Contacto</th>
                <th className={thClass}>Llegó por</th>
                <th className={`${thClass} text-right`}>Compras</th>
                <th className={`${thClass} text-right`}>Total comprado</th>
                <th className={thClass}>Última compra</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {customers.map(c => {
                const s = statsBy.get(c.id);
                return (
                  <tr key={c.id} className="relative hover:bg-rm-cream/40">
                    <td className="px-4 py-3">
                      <Link href={`/admin/clientas/${c.id}`} className="font-medium after:absolute after:inset-0 hover:underline">
                        {c.fullName ?? 'Sin nombre'}
                      </Link>
                      <span className="mt-0.5 flex flex-wrap gap-1">
                        {c.userId && <StatusBadge label="Cuenta" tone="bg-sky-100 text-sky-900" />}
                        {c.acceptsMarketing && <StatusBadge label="Promociones" tone="bg-rm-sand text-rm-ink" />}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {c.email && <span className="block max-w-56 truncate">{c.email}</span>}
                      {c.phone && <span className="block tabular-nums">{c.phone}</span>}
                      {!c.email && !c.phone && '—'}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">{ACQUISITION_SOURCE[c.source]}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{s?._count ?? 0}</td>
                    <td className="px-4 py-3 text-right font-medium tabular-nums">{s ? formatCOP(s._sum.total ?? 0) : '—'}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{s?._max.createdAt ? formatDate(s._max.createdAt) : '—'}</td>
                  </tr>
                );
              })}
              {customers.length === 0 && <EmptyRow colSpan={6}>{q || filter ? 'No hay clientas que coincidan.' : 'Todavía no hay clientas registradas.'}</EmptyRow>}
            </tbody>
          </table>
        </div>

        {pages > 1 && (
          <nav aria-label="Páginas" className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">
              Página {page} de {pages} · {total} clientas
            </span>
            <span className="flex gap-2">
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
            </span>
          </nav>
        )}
      </div>
    </>
  );
}
