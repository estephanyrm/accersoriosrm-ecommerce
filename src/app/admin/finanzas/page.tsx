import { Download, Info } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { MarginSetting } from '@/components/admin/MarginSetting';
import { MonthlyChart } from '@/components/admin/MonthlyChart';
import { PageHeader } from '@/components/admin/PageHeader';
import { Role } from '@/generated/prisma/client';
import { addDaysYMD, isYMD, monthStartYMD, todayCO } from '@/lib/dates';
import { formatCOP, formatDate } from '@/lib/format';
import { EXPENSE_CATEGORY, SALES_CHANNEL } from '@/lib/labels';
import { cn } from '@/lib/utils';
import { getFinanceReport, getMonthlySeries } from '@/server/finance';
import { requireStaff } from '@/server/session';

export const metadata: Metadata = { title: 'Finanzas' };

const shiftMonth = (ymd: string, delta: number) => {
  const d = new Date(`${ymd.slice(0, 7)}-01T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + delta);
  return d.toISOString().slice(0, 10);
};

/** Periodos rápidos */
const presets = (today: string) => {
  const month = monthStartYMD(today);
  const lastMonthStart = shiftMonth(today, -1);
  return [
    { key: 'hoy', label: 'Hoy', from: today, to: today },
    { key: '7d', label: 'Últimos 7 días', from: addDaysYMD(today, -6), to: today },
    { key: 'mes', label: 'Este mes', from: month, to: today },
    { key: 'mes-pasado', label: 'Mes pasado', from: lastMonthStart, to: addDaysYMD(month, -1) },
    { key: '3m', label: 'Últimos 3 meses', from: shiftMonth(today, -2), to: today },
    { key: 'ano', label: 'Este año', from: `${today.slice(0, 4)}-01-01`, to: today },
  ];
};

const Tile = ({ label, value, hint, tone }: { label: string; value: string; hint?: React.ReactNode; tone?: 'negative' }) => (
  <div className="rounded-xl border bg-white p-5">
    <p className="text-sm text-muted-foreground">{label}</p>
    <p className={cn('mt-2 font-heading text-2xl tabular-nums md:text-3xl', tone === 'negative' && 'text-destructive')}>{value}</p>
    {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
  </div>
);

export default async function FinancePage({ searchParams }: PageProps<'/admin/finanzas'>) {
  await requireStaff([Role.SUPER_ADMIN], '/admin/finanzas');
  const sp = await searchParams;
  const today = todayCO();
  const options = presets(today);
  const preset = options.find(p => p.key === sp.periodo);
  const custom = isYMD(sp.desde) && isYMD(sp.hasta) && sp.desde <= sp.hasta ? { from: sp.desde, to: sp.hasta > today ? today : sp.hasta } : null;
  const range = custom ?? preset ?? options[2];
  const active = custom ? null : (preset?.key ?? 'mes');

  const [r, series] = await Promise.all([getFinanceReport(range), getMonthlySeries(6, today)]);
  const period = range.from === range.to ? formatDate(`${range.from}T12:00:00Z`, { dateStyle: 'long' }) : `${formatDate(`${range.from}T12:00:00Z`)} – ${formatDate(`${range.to}T12:00:00Z`)}`;
  const exportHref = `/admin/finanzas/exportar?desde=${range.from}&hasta=${range.to}`;

  return (
    <>
      <PageHeader
        title="Finanzas"
        description="Tus ingresos, gastos y ganancias, calculados automáticamente."
        actions={
          <a href={exportHref} className="inline-flex h-9 items-center gap-1.5 rounded-lg border bg-white px-3 text-sm font-medium hover:bg-rm-cream">
            <Download className="size-4" /> Descargar para Excel
          </a>
        }
      />
      <div className="space-y-6 p-6 lg:p-10">
        <div className="flex flex-wrap items-center gap-3">
          <nav aria-label="Periodo" className="flex flex-wrap gap-1.5">
            {options.map(p => (
              <Link
                key={p.key}
                href={p.key === 'mes' ? '/admin/finanzas' : `/admin/finanzas?periodo=${p.key}`}
                aria-current={active === p.key ? 'page' : undefined}
                className={cn(
                  'rounded-full border px-3 py-1.5 text-sm transition-colors',
                  active === p.key ? 'border-rm-navy bg-rm-navy text-white' : 'bg-white hover:border-rm-navy/40',
                )}
              >
                {p.label}
              </Link>
            ))}
          </nav>
          <form action="/admin/finanzas" className="flex flex-wrap items-center gap-2 text-sm lg:ml-auto">
            <label className="sr-only" htmlFor="desde">
              Desde
            </label>
            <input id="desde" name="desde" type="date" max={today} defaultValue={range.from} className="h-9 rounded-lg border bg-white px-2" />
            <span className="text-muted-foreground">a</span>
            <label className="sr-only" htmlFor="hasta">
              Hasta
            </label>
            <input id="hasta" name="hasta" type="date" max={today} defaultValue={range.to} className="h-9 rounded-lg border bg-white px-2" />
            <button className="h-9 rounded-lg border bg-white px-3 font-medium hover:bg-rm-cream">Ver</button>
          </form>
        </div>

        <section aria-labelledby="ganancia" className="grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,2fr)]">
          <div className="flex flex-col justify-between rounded-xl bg-rm-navy p-6 text-white">
            <div>
              <h2 id="ganancia" className="text-sm text-white/70">
                Ganancia neta · {period}
              </h2>
              <p className={cn('mt-3 font-heading text-5xl tabular-nums', r.netProfit < 0 && 'text-red-300')}>{formatCOP(r.netProfit)}</p>
              <p className="mt-2 text-sm text-white/70">
                {r.revenue > 0 ? `Te quedan ${r.netMargin.toLocaleString('es-CO')} de cada 100 pesos que vendes` : 'Todavía no hay ventas en este periodo'}
              </p>
            </div>
            <p className="mt-6 text-xs text-white/50">
              Ingresos − costo de las piezas vendidas − gastos del negocio. La mercancía comprada no se resta dos veces: su costo entra cuando vendes cada pieza.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Tile label="Ingresos" value={formatCOP(r.revenue)} hint={`${r.orders} ${r.orders === 1 ? 'venta' : 'ventas'} · ticket promedio ${formatCOP(r.averageTicket)}`} />
            <Tile
              label="Costo de las piezas vendidas"
              value={formatCOP(r.costOfGoods)}
              hint={r.estimatedCost > 0 ? `${formatCOP(r.estimatedCost)} estimado con tu ${r.margin} % de ganancia` : 'Según el costo de cada producto'}
            />
            <Tile label="Ganancia bruta" value={formatCOP(r.grossProfit)} hint={`Margen ${r.grossMargin.toLocaleString('es-CO')} %`} tone={r.grossProfit < 0 ? 'negative' : undefined} />
            <Tile
              label="Gastos del negocio"
              value={formatCOP(r.operatingExpenses)}
              hint={
                <Link href="/admin/egresos" className="underline-offset-2 hover:underline">
                  Empaques, publicidad, envíos y otros →
                </Link>
              }
            />
          </div>
        </section>

        <section className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-xl border bg-white p-5">
            <div className="flex items-start gap-3">
              <Info className="mt-0.5 size-4 shrink-0 text-rm-gold" />
              <div className="space-y-3">
                <p className="text-sm">
                  {r.unitsWithoutCost > 0 ? (
                    <>
                      <strong className="font-medium">{r.unitsWithoutCost} {r.unitsWithoutCost === 1 ? 'pieza vendida no tiene' : 'piezas vendidas no tienen'} costo registrado.</strong> Su costo se estima con tu
                      porcentaje de ganancia. Para un cálculo exacto, escribe el costo en cada producto.
                    </>
                  ) : (
                    'Cuando una pieza no tiene costo registrado, su costo se estima con este porcentaje de ganancia.'
                  )}
                </p>
                <MarginSetting value={r.margin} />
              </div>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Tile label="Mercancía comprada" value={formatCOP(r.inventoryPurchases)} hint="Registrada en Egresos" />
            <Tile label="Dinero que entró menos el que salió" value={formatCOP(r.cashFlow)} hint="Ingresos − todos los egresos" tone={r.cashFlow < 0 ? 'negative' : undefined} />
          </div>
        </section>

        <section className="rounded-xl border bg-white p-5">
          <h2 className="mb-4 text-lg">Últimos 6 meses</h2>
          <MonthlyChart data={series} />
        </section>

        <div className="grid gap-6 xl:grid-cols-2">
          <section className="rounded-xl border bg-white">
            <h2 className="border-b px-5 py-4 text-lg">Ventas por canal</h2>
            {r.byChannel.length === 0 ? (
              <p className="p-5 text-sm text-muted-foreground">Sin ventas en este periodo.</p>
            ) : (
              <table className="w-full text-sm">
                <thead className="text-left text-xs text-muted-foreground">
                  <tr>
                    <th className="px-5 py-2 font-medium">Canal</th>
                    <th className="px-3 py-2 text-right font-medium">Ventas</th>
                    <th className="px-3 py-2 text-right font-medium">Vendido</th>
                    <th className="px-5 py-2 text-right font-medium">Ganancia</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {r.byChannel.map(c => (
                    <tr key={c.channel}>
                      <td className="px-5 py-2.5">{SALES_CHANNEL[c.channel]}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{c.orders}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{formatCOP(c.revenue)}</td>
                      <td className="px-5 py-2.5 text-right tabular-nums">
                        {formatCOP(c.profit)} <span className="text-xs text-muted-foreground">({c.margin.toLocaleString('es-CO')} %)</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>

          <section className="rounded-xl border bg-white">
            <h2 className="border-b px-5 py-4 text-lg">Egresos por categoría</h2>
            {r.expensesByCategory.length === 0 ? (
              <p className="p-5 text-sm text-muted-foreground">
                Sin egresos en este periodo.{' '}
                <Link href="/admin/egresos" className="underline underline-offset-2">
                  Registrar uno
                </Link>
              </p>
            ) : (
              <ul className="space-y-3 p-5">
                {r.expensesByCategory.map(e => (
                  <li key={e.category} className="grid grid-cols-[9rem_1fr_6.5rem] items-center gap-3 text-sm">
                    <span className="truncate">{EXPENSE_CATEGORY[e.category]}</span>
                    <span className="h-2 overflow-hidden rounded-full bg-rm-sand">
                      <span className="block h-full rounded-full bg-rm-gold" style={{ width: `${Math.max(2, (e.amount / r.expenseTotal) * 100)}%` }} />
                    </span>
                    <span className="text-right tabular-nums">{formatCOP(e.amount)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <section className="rounded-xl border bg-white">
          <h2 className="border-b px-5 py-4 text-lg">Las piezas que más ganancia te dejan</h2>
          {r.topProducts.length === 0 ? (
            <p className="p-5 text-sm text-muted-foreground">Sin ventas en este periodo.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-xs text-muted-foreground">
                  <tr>
                    <th className="px-5 py-2 font-medium">Pieza</th>
                    <th className="px-3 py-2 text-right font-medium">Unidades</th>
                    <th className="px-3 py-2 text-right font-medium">Vendido</th>
                    <th className="px-3 py-2 text-right font-medium">Ganancia</th>
                    <th className="px-5 py-2 text-right font-medium">Margen</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {r.topProducts.map(p => (
                    <tr key={`${p.productId}-${p.name}`}>
                      <td className="px-5 py-2.5">
                        {p.productId ? (
                          <Link href={`/admin/productos/${p.productId}`} className="hover:underline">
                            {p.name}
                          </Link>
                        ) : (
                          p.name
                        )}
                        {p.estimated && <span className="ml-1.5 text-xs text-muted-foreground">costo estimado</span>}
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{p.units}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{formatCOP(p.revenue)}</td>
                      <td className="px-3 py-2.5 text-right font-medium tabular-nums">{formatCOP(p.profit)}</td>
                      <td className="px-5 py-2.5 text-right tabular-nums">{p.margin.toLocaleString('es-CO')} %</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
