import { FileText } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { DeleteExpenseButton, ExpenseDialog } from '@/components/admin/ExpenseDialog';
import { PageHeader } from '@/components/admin/PageHeader';
import { Role, type ExpenseCategory } from '@/generated/prisma/client';
import { dbDateToYMD, todayCO, ymdToDbDate } from '@/lib/dates';
import { formatCOP, formatDate } from '@/lib/format';
import { EXPENSE_CATEGORY } from '@/lib/labels';
import { cn } from '@/lib/utils';
import { EXPENSE_CATEGORIES } from '@/lib/validation/finance';
import { db } from '@/server/db';
import { requireStaff } from '@/server/session';

export const metadata: Metadata = { title: 'Egresos' };

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

const monthBounds = (month: string) => {
  const [y, m] = month.split('-').map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return { from: `${month}-01`, to: `${month}-${String(last).padStart(2, '0')}` };
};

const shiftMonth = (month: string, delta: number) => {
  const d = new Date(`${month}-01T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + delta);
  return d.toISOString().slice(0, 7);
};

const monthName = (month: string) => {
  const s = new Intl.DateTimeFormat('es-CO', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${month}-01T12:00:00Z`));
  return s.charAt(0).toUpperCase() + s.slice(1);
};

export default async function ExpensesPage({ searchParams }: PageProps<'/admin/egresos'>) {
  await requireStaff([Role.SUPER_ADMIN], '/admin/egresos');
  const sp = await searchParams;
  const today = todayCO();
  const month = typeof sp.mes === 'string' && MONTH.test(sp.mes) ? sp.mes : today.slice(0, 7);
  const category = EXPENSE_CATEGORIES.includes(sp.categoria as ExpenseCategory) ? (sp.categoria as ExpenseCategory) : undefined;
  const { from, to } = monthBounds(month);
  const range = { gte: ymdToDbDate(from), lte: ymdToDbDate(to) };

  const [expenses, byCategory, previous] = await Promise.all([
    db.expense.findMany({
      where: { date: range, ...(category && { category }) },
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
      take: 500,
      include: { createdBy: { select: { name: true } } },
    }),
    db.expense.groupBy({ by: ['category'], where: { date: range }, _sum: { amount: true } }),
    db.expense.aggregate({ where: { date: { gte: ymdToDbDate(monthBounds(shiftMonth(month, -1)).from), lte: ymdToDbDate(monthBounds(shiftMonth(month, -1)).to) } }, _sum: { amount: true } }),
  ]);

  const monthTotal = byCategory.reduce((a, c) => a + (c._sum.amount ?? 0), 0);
  const listTotal = expenses.reduce((a, e) => a + e.amount, 0);
  const prevTotal = previous._sum.amount ?? 0;
  const change = prevTotal > 0 ? Math.round(((monthTotal - prevTotal) / prevTotal) * 100) : null;
  const sorted = [...byCategory].sort((a, b) => (b._sum.amount ?? 0) - (a._sum.amount ?? 0));
  const href = (params: { mes?: string; categoria?: string }) => {
    const q = new URLSearchParams();
    const merged = { mes: month, categoria: category, ...params };
    if (merged.mes && merged.mes !== today.slice(0, 7)) q.set('mes', merged.mes);
    if (merged.categoria) q.set('categoria', merged.categoria);
    const s = q.toString();
    return `/admin/egresos${s ? `?${s}` : ''}`;
  };

  return (
    <>
      <PageHeader title="Egresos" description="Registra lo que gastas para conocer tu ganancia real." actions={<ExpenseDialog today={today} />} />
      <div className="space-y-6 p-6 lg:p-10">
        <div className="flex flex-wrap items-center gap-3">
          <nav aria-label="Cambiar de mes" className="flex items-center gap-1 rounded-lg border bg-white p-1 text-sm">
            <Link href={href({ mes: shiftMonth(month, -1) })} className="rounded-md px-2.5 py-1 hover:bg-rm-cream" aria-label="Mes anterior">
              ←
            </Link>
            <span className="min-w-36 text-center font-medium">{monthName(month)}</span>
            {month < today.slice(0, 7) ? (
              <Link href={href({ mes: shiftMonth(month, 1) })} className="rounded-md px-2.5 py-1 hover:bg-rm-cream" aria-label="Mes siguiente">
                →
              </Link>
            ) : (
              <span className="px-2.5 py-1 text-muted-foreground/40" aria-hidden>
                →
              </span>
            )}
          </nav>
          <Link href="/admin/finanzas" className="ml-auto text-sm text-muted-foreground hover:text-foreground">
            Ver ganancias del mes →
          </Link>
        </div>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
          <section className="rounded-xl border bg-white p-5">
            <p className="text-sm text-muted-foreground">Total gastado en el mes</p>
            <p className="mt-2 font-heading text-4xl">{formatCOP(monthTotal)}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {change === null ? 'Sin egresos el mes anterior' : `${change > 0 ? '+' : ''}${change} % frente al mes anterior (${formatCOP(prevTotal)})`}
            </p>
          </section>
          <section className="rounded-xl border bg-white p-5">
            <h2 className="text-sm text-muted-foreground">Por categoría</h2>
            {sorted.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">Todavía no hay egresos este mes.</p>
            ) : (
              <ul className="mt-3 space-y-2.5">
                {sorted.map(c => {
                  const amount = c._sum.amount ?? 0;
                  return (
                    <li key={c.category} className="grid grid-cols-[9rem_1fr_6.5rem] items-center gap-3 text-sm">
                      <span className="truncate">{EXPENSE_CATEGORY[c.category]}</span>
                      <span className="h-2 overflow-hidden rounded-full bg-rm-sand">
                        <span className="block h-full rounded-full bg-rm-gold" style={{ width: `${Math.max(2, (amount / monthTotal) * 100)}%` }} />
                      </span>
                      <span className="text-right tabular-nums">{formatCOP(amount)}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        <nav aria-label="Filtrar por categoría" className="flex flex-wrap gap-1.5">
          {[undefined, ...EXPENSE_CATEGORIES].map(c => (
            <Link
              key={c ?? 'todas'}
              href={href({ categoria: c })}
              aria-current={category === c ? 'page' : undefined}
              className={cn(
                'rounded-full border px-3 py-1.5 text-sm transition-colors',
                category === c ? 'border-rm-navy bg-rm-navy text-white' : 'bg-white hover:border-rm-navy/40',
              )}
            >
              {c ? EXPENSE_CATEGORY[c] : 'Todas'}
            </Link>
          ))}
        </nav>

        <div className="overflow-x-auto rounded-xl border bg-white">
          <table className="w-full text-sm">
            <thead className="border-b bg-rm-cream/60 text-left text-xs tracking-wide text-muted-foreground uppercase">
              <tr>
                <th className="px-4 py-3 font-medium">Fecha</th>
                <th className="px-4 py-3 font-medium">Descripción</th>
                <th className="px-4 py-3 font-medium">Categoría</th>
                <th className="px-4 py-3 font-medium">Pagado con</th>
                <th className="px-4 py-3 text-right font-medium">Valor</th>
                <th className="px-4 py-3">
                  <span className="sr-only">Acciones</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {expenses.map(e => (
                <tr key={e.id} className="hover:bg-rm-cream/40">
                  <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{formatDate(e.date, { timeZone: 'UTC' })}</td>
                  <td className="px-4 py-3">
                    <span className="flex items-center gap-1.5">
                      {e.description}
                      {e.receiptUrl && (
                        <a href={e.receiptUrl} target="_blank" rel="noreferrer" className="text-rm-gold hover:text-rm-navy" aria-label="Ver factura">
                          <FileText className="size-3.5" />
                        </a>
                      )}
                    </span>
                    {(e.supplier || e.createdBy) && (
                      <span className="block text-xs text-muted-foreground">
                        {[e.supplier, e.createdBy && `registró ${e.createdBy.name.split(' ')[0]}`].filter(Boolean).join(' · ')}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">{EXPENSE_CATEGORY[e.category]}</td>
                  <td className="px-4 py-3 text-muted-foreground">{e.sourceAccount ?? '—'}</td>
                  <td className="px-4 py-3 text-right font-medium whitespace-nowrap tabular-nums">{formatCOP(e.amount)}</td>
                  <td className="px-2 py-2 whitespace-nowrap">
                    <div className="flex justify-end">
                      <ExpenseDialog
                        today={today}
                        expense={{
                          id: e.id,
                          date: dbDateToYMD(e.date),
                          category: e.category,
                          description: e.description,
                          amount: String(e.amount),
                          supplier: e.supplier ?? '',
                          sourceAccount: e.sourceAccount ?? '',
                          receiptUrl: e.receiptUrl,
                          receiptPublicId: e.receiptPublicId,
                        }}
                      />
                      <DeleteExpenseButton id={e.id} description={e.description} />
                    </div>
                  </td>
                </tr>
              ))}
              {expenses.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-muted-foreground">
                    {category ? `No hay egresos de ${EXPENSE_CATEGORY[category].toLowerCase()} en este mes.` : 'No hay egresos registrados en este mes.'}
                  </td>
                </tr>
              )}
            </tbody>
            {expenses.length > 0 && (
              <tfoot className="border-t bg-rm-cream/40 text-sm">
                <tr>
                  <td colSpan={4} className="px-4 py-3 font-medium">
                    {category ? `Total ${EXPENSE_CATEGORY[category].toLowerCase()}` : 'Total del mes'} · {expenses.length} {expenses.length === 1 ? 'egreso' : 'egresos'}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums">{formatCOP(listTotal)}</td>
                  <td />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
    </>
  );
}
