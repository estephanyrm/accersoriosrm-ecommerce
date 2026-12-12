import 'server-only';
import { ExpenseCategory, OrderStatus, Prisma, type SalesChannel } from '@/generated/prisma/client';
import { addDaysYMD, dayStartCO, ymdToDbDate } from '@/lib/dates';
import { db } from './db';

/** Estados que cuentan como venta realizada (dinero recibido) */
export const SOLD_STATUSES: OrderStatus[] = [OrderStatus.PAID, OrderStatus.PREPARING, OrderStatus.SHIPPED, OrderStatus.DELIVERED];

export async function getBusinessSettings() {
  const row = await db.businessSettings.findUnique({ where: { id: 'default' } });
  return { defaultMarginPercent: row?.defaultMarginPercent ?? 50 };
}

type Range = { from: string; to: string };
const orderRange = ({ from, to }: Range) => ({ gte: dayStartCO(from), lt: dayStartCO(addDaysYMD(to, 1)) });
const expenseRange = ({ from, to }: Range) => ({ gte: ymdToDbDate(from), lte: ymdToDbDate(to) });
const SOLD_SQL = Prisma.join(SOLD_STATUSES.map(s => Prisma.sql`${s}::"OrderStatus"`));

/**
 * Costo de lo vendido: usa el costo guardado en cada línea; si la pieza no tiene costo,
 * lo estima con el % de ganancia del negocio (precio × (1 − %)).
 */
const costSql = (margin: number) => Prisma.sql`
  SUM(CASE WHEN i."unitCost" > 0 THEN i."unitCost" * i.quantity ELSE 0 END)::int AS "realCost",
  SUM(CASE WHEN i."unitCost" > 0 THEN 0 ELSE ROUND(i."unitPrice" * i.quantity * ${(100 - margin) / 100}::numeric) END)::int AS "estimatedCost",
  SUM(CASE WHEN i."unitCost" > 0 THEN 0 ELSE i.quantity END)::int AS "unitsWithoutCost"`;

type CostRow = { realCost: number | null; estimatedCost: number | null; unitsWithoutCost: number | null };

export async function getFinanceReport(range: Range) {
  const { defaultMarginPercent: margin } = await getBusinessSettings();
  const paid = orderRange(range);

  const [orders, costs, byChannel, topProducts, expenses] = await Promise.all([
    db.order.aggregate({
      where: { status: { in: SOLD_STATUSES }, paidAt: paid },
      _sum: { total: true, subtotal: true, discount: true, shippingCost: true },
      _count: true,
    }),
    db.$queryRaw<CostRow[]>(Prisma.sql`
      SELECT ${costSql(margin)}
      FROM "OrderItem" i JOIN "Order" o ON o.id = i."orderId"
      WHERE o.status IN (${SOLD_SQL}) AND o."paidAt" >= ${paid.gte} AND o."paidAt" < ${paid.lt}`),
    db.$queryRaw<({ channel: SalesChannel; orders: number; revenue: number } & CostRow)[]>(Prisma.sql`
      SELECT o.channel, COUNT(DISTINCT o.id)::int AS orders, SUM(i.total)::int AS revenue, ${costSql(margin)}
      FROM "OrderItem" i JOIN "Order" o ON o.id = i."orderId"
      WHERE o.status IN (${SOLD_SQL}) AND o."paidAt" >= ${paid.gte} AND o."paidAt" < ${paid.lt}
      GROUP BY o.channel ORDER BY revenue DESC`),
    db.$queryRaw<({ name: string; productId: string | null; units: number; revenue: number } & CostRow)[]>(Prisma.sql`
      SELECT COALESCE(p.name, i."productName") AS name, i."productId", SUM(i.quantity)::int AS units, SUM(i.total)::int AS revenue, ${costSql(margin)}
      FROM "OrderItem" i JOIN "Order" o ON o.id = i."orderId" LEFT JOIN "Product" p ON p.id = i."productId"
      WHERE o.status IN (${SOLD_SQL}) AND o."paidAt" >= ${paid.gte} AND o."paidAt" < ${paid.lt}
      GROUP BY 1, 2`),
    db.expense.groupBy({ by: ['category'], where: { date: expenseRange(range) }, _sum: { amount: true }, _count: true }),
  ]);

  const cost = (r: CostRow) => (r.realCost ?? 0) + (r.estimatedCost ?? 0);
  const c = costs[0] ?? { realCost: 0, estimatedCost: 0, unitsWithoutCost: 0 };

  const revenue = orders._sum.total ?? 0;
  const costOfGoods = cost(c);
  const grossProfit = revenue - costOfGoods;
  const expenseTotal = expenses.reduce((a, e) => a + (e._sum.amount ?? 0), 0);
  const inventoryPurchases = expenses.find(e => e.category === ExpenseCategory.INVENTORY)?._sum.amount ?? 0;
  const operatingExpenses = expenseTotal - inventoryPurchases;
  const netProfit = grossProfit - operatingExpenses;
  const pct = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 1000) / 10 : 0);

  return {
    margin,
    orders: orders._count,
    revenue,
    discount: orders._sum.discount ?? 0,
    shippingCharged: orders._sum.shippingCost ?? 0,
    costOfGoods,
    estimatedCost: c.estimatedCost ?? 0,
    unitsWithoutCost: c.unitsWithoutCost ?? 0,
    grossProfit,
    grossMargin: pct(grossProfit, revenue),
    expenseTotal,
    inventoryPurchases,
    operatingExpenses,
    netProfit,
    netMargin: pct(netProfit, revenue),
    cashFlow: revenue - expenseTotal,
    averageTicket: orders._count ? Math.round(revenue / orders._count) : 0,
    byChannel: byChannel.map(r => ({ channel: r.channel, orders: r.orders, revenue: r.revenue, profit: r.revenue - cost(r), margin: pct(r.revenue - cost(r), r.revenue) })),
    topProducts: topProducts
      .map(r => ({ name: r.name, productId: r.productId, units: r.units, revenue: r.revenue, profit: r.revenue - cost(r), margin: pct(r.revenue - cost(r), r.revenue), estimated: (r.unitsWithoutCost ?? 0) > 0 }))
      .sort((a, b) => b.profit - a.profit)
      .slice(0, 10),
    expensesByCategory: expenses
      .map(e => ({ category: e.category, amount: e._sum.amount ?? 0, count: e._count }))
      .sort((a, b) => b.amount - a.amount),
  };
}
export type FinanceReport = Awaited<ReturnType<typeof getFinanceReport>>;

/** Ingresos, costo y egresos de los últimos `months` meses (incluye el actual) */
export async function getMonthlySeries(months: number, today: string) {
  const { defaultMarginPercent: margin } = await getBusinessSettings();
  const first = new Date(`${today.slice(0, 7)}-01T00:00:00Z`);
  first.setUTCMonth(first.getUTCMonth() - (months - 1));
  const from = first.toISOString().slice(0, 10);

  const [sales, spend] = await Promise.all([
    db.$queryRaw<({ month: string; revenue: number } & CostRow)[]>(Prisma.sql`
      SELECT to_char(o."paidAt" - interval '5 hours', 'YYYY-MM') AS month, SUM(i.total)::int AS revenue, ${costSql(margin)}
      FROM "OrderItem" i JOIN "Order" o ON o.id = i."orderId"
      WHERE o.status IN (${SOLD_SQL}) AND o."paidAt" >= ${dayStartCO(from)}
      GROUP BY 1`),
    db.$queryRaw<{ month: string; amount: number; operating: number }[]>(Prisma.sql`
      SELECT to_char("date", 'YYYY-MM') AS month, SUM(amount)::int AS amount,
             SUM(CASE WHEN category = 'INVENTORY' THEN 0 ELSE amount END)::int AS operating
      FROM "Expense" WHERE "date" >= ${ymdToDbDate(from)} GROUP BY 1`),
  ]);
  // Ingresos por pedido (incluye envío cobrado y descuentos) para cuadrar con el resumen
  const totals = await db.$queryRaw<{ month: string; total: number }[]>(Prisma.sql`
    SELECT to_char("paidAt" - interval '5 hours', 'YYYY-MM') AS month, SUM(total)::int AS total
    FROM "Order" WHERE status IN (${SOLD_SQL}) AND "paidAt" >= ${dayStartCO(from)} GROUP BY 1`);

  return Array.from({ length: months }, (_, k) => {
    const d = new Date(first);
    d.setUTCMonth(first.getUTCMonth() + k);
    const month = d.toISOString().slice(0, 7);
    const s = sales.find(r => r.month === month);
    const e = spend.find(r => r.month === month);
    const revenue = totals.find(r => r.month === month)?.total ?? 0;
    const costOfGoods = s ? (s.realCost ?? 0) + (s.estimatedCost ?? 0) : 0;
    return {
      month,
      revenue,
      expenses: e?.amount ?? 0,
      netProfit: revenue - costOfGoods - (e?.operating ?? 0),
    };
  });
}
