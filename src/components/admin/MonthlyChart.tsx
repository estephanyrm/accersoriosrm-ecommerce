import { formatCOP } from '@/lib/format';
import { cn } from '@/lib/utils';

/** Paleta validada (daltonismo y contraste) para dos series sobre fondo blanco */
const INCOME = '#4a68a6';
const SPEND = '#c98b2e';

type Point = { month: string; revenue: number; expenses: number; netProfit: number };

const monthLabel = (month: string, style: 'short' | 'long' = 'short') => {
  const s = new Intl.DateTimeFormat('es-CO', { month: style, ...(style === 'long' && { year: 'numeric' }), timeZone: 'UTC' })
    .format(new Date(`${month}-01T12:00:00Z`))
    .replace('.', '');
  return s.charAt(0).toUpperCase() + s.slice(1);
};

/** Divisiones redondas del eje: 1, 2 o 5 × 10^n */
const niceStep = (max: number, ticks = 4) => {
  const raw = max / ticks;
  const pow = 10 ** Math.floor(Math.log10(raw || 1));
  const step = [1, 2, 5, 10].map(m => m * pow).find(s => s >= raw) ?? raw;
  return step;
};

const compact = (value: number) =>
  value >= 1_000_000 ? `${(value / 1_000_000).toLocaleString('es-CO', { maximumFractionDigits: 1 })} M` : value >= 1000 ? `${Math.round(value / 1000)} mil` : String(value);

/** Columnas agrupadas: ingresos vs. egresos por mes, con detalle al pasar el mouse y vista de tabla */
export const MonthlyChart = ({ data }: { data: Point[] }) => {
  const peak = Math.max(...data.flatMap(d => [d.revenue, d.expenses]), 0);
  const step = niceStep(peak || 100_000);
  const top = Math.max(step, Math.ceil(peak / step) * step);
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step).reverse();
  const h = (v: number) => `${(v / top) * 100}%`;

  return (
    <figure className="space-y-4">
      <figcaption className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm" style={{ background: INCOME }} /> Ingresos
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm" style={{ background: SPEND }} /> Egresos
        </span>
      </figcaption>

      <div className="grid grid-cols-[3.5rem_1fr] gap-2" aria-hidden>
        <div className="relative h-56">
          {ticks.map(t => (
            <span key={t} className="absolute right-0 -translate-y-1/2 text-[11px] text-muted-foreground tabular-nums" style={{ top: `${100 - (t / top) * 100}%` }}>
              {compact(t)}
            </span>
          ))}
        </div>
        <div className="relative h-56">
          {ticks.map(t => (
            <span key={t} className="absolute inset-x-0 h-px bg-rm-sand" style={{ top: `${100 - (t / top) * 100}%` }} />
          ))}
          <ol className="relative flex h-full items-end justify-around">
            {data.map((d, i) => (
              <li key={d.month} className="group relative flex h-full flex-1 items-end justify-center gap-0.5">
                {/* Zona de hover más grande que las barras */}
                <span className="absolute inset-x-0.5 inset-y-0 rounded-md group-hover:bg-rm-cream/70" />
                <span className="relative w-[min(24px,30%)] rounded-t-[4px]" style={{ height: h(d.revenue), background: INCOME }} />
                <span className="relative w-[min(24px,30%)] rounded-t-[4px]" style={{ height: h(d.expenses), background: SPEND }} />
                {/* Detalle del mes */}
                <span
                  className={cn(
                    'pointer-events-none absolute bottom-full z-10 mb-2 hidden w-52 rounded-lg border bg-white p-3 text-xs shadow-lg group-hover:block',
                    i < data.length / 2 ? 'left-0' : 'right-0',
                  )}
                >
                  <span className="block font-medium">{monthLabel(d.month, 'long')}</span>
                  <span className="mt-1.5 flex justify-between gap-3">
                    <span className="flex items-center gap-1.5">
                      <span className="size-2 rounded-sm" style={{ background: INCOME }} /> Ingresos
                    </span>
                    <span className="tabular-nums">{formatCOP(d.revenue)}</span>
                  </span>
                  <span className="mt-1 flex justify-between gap-3">
                    <span className="flex items-center gap-1.5">
                      <span className="size-2 rounded-sm" style={{ background: SPEND }} /> Egresos
                    </span>
                    <span className="tabular-nums">{formatCOP(d.expenses)}</span>
                  </span>
                  <span className="mt-1.5 flex justify-between gap-3 border-t pt-1.5 font-medium">
                    Ganancia neta <span className="tabular-nums">{formatCOP(d.netProfit)}</span>
                  </span>
                </span>
              </li>
            ))}
          </ol>
        </div>
        <span />
        <ol className="flex justify-around">
          {data.map(d => (
            <li key={d.month} className="flex-1 text-center text-xs text-muted-foreground">
              {monthLabel(d.month)}
            </li>
          ))}
        </ol>
      </div>

      <details className="text-sm">
        <summary className="cursor-pointer text-muted-foreground hover:text-foreground">Ver como tabla</summary>
        <table className="mt-3 w-full">
          <thead className="text-left text-xs text-muted-foreground">
            <tr>
              <th className="py-1.5 font-medium">Mes</th>
              <th className="py-1.5 text-right font-medium">Ingresos</th>
              <th className="py-1.5 text-right font-medium">Egresos</th>
              <th className="py-1.5 text-right font-medium">Ganancia neta</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {data.map(d => (
              <tr key={d.month}>
                <td className="py-1.5">{monthLabel(d.month, 'long')}</td>
                <td className="py-1.5 text-right tabular-nums">{formatCOP(d.revenue)}</td>
                <td className="py-1.5 text-right tabular-nums">{formatCOP(d.expenses)}</td>
                <td className={cn('py-1.5 text-right font-medium tabular-nums', d.netProfit < 0 && 'text-destructive')}>{formatCOP(d.netProfit)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
};
