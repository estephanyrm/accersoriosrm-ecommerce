import { Role } from '@/generated/prisma/client';
import { addDaysYMD, dayStartCO, isYMD, todayCO, ymdToDbDate } from '@/lib/dates';
import { EXPENSE_CATEGORY, PAYMENT_METHOD, SALES_CHANNEL } from '@/lib/labels';
import { db } from '@/server/db';
import { getBusinessSettings, SOLD_STATUSES } from '@/server/finance';
import { orderLabel } from '@/server/orders';
import { getSession } from '@/server/session';

/** Celda CSV segura: comillas escapadas y sin fórmulas inyectadas al abrir en Excel */
const cell = (value: string | number | null | undefined) => {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number') return String(value);
  const safe = /^[=+\-@]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
};
const row = (values: (string | number | null | undefined)[]) => values.map(cell).join(';');
/** dd/mm/aaaa, el formato que Excel en español reconoce como fecha */
const fmtDate = (d: Date, timeZone = 'America/Bogota') =>
  new Intl.DateTimeFormat('es-CO', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone }).format(d);

/** Ventas y egresos del periodo en CSV (separado por ; para Excel en español) */
export async function GET(request: Request) {
  const session = await getSession();
  if (!session || (session.user as { role?: string }).role !== Role.SUPER_ADMIN) return new Response('No autorizado', { status: 401 });

  const url = new URL(request.url);
  const today = todayCO();
  const from = isYMD(url.searchParams.get('desde')) ? url.searchParams.get('desde')! : `${today.slice(0, 7)}-01`;
  const to = isYMD(url.searchParams.get('hasta')) ? url.searchParams.get('hasta')! : today;
  if (from > to) return new Response('Rango inválido', { status: 400 });

  const { defaultMarginPercent: margin } = await getBusinessSettings();
  const [orders, expenses] = await Promise.all([
    db.order.findMany({
      where: { status: { in: SOLD_STATUSES }, paidAt: { gte: dayStartCO(from), lt: dayStartCO(addDaysYMD(to, 1)) } },
      orderBy: { paidAt: 'asc' },
      include: { items: true, customer: { select: { fullName: true } } },
    }),
    db.expense.findMany({ where: { date: { gte: ymdToDbDate(from), lte: ymdToDbDate(to) } }, orderBy: { date: 'asc' } }),
  ]);

  const lines: string[] = [row([`Accesorios RM · ventas y egresos del ${from} al ${to}`]), ''];
  lines.push(row(['VENTAS']));
  lines.push(row(['Fecha', 'Pedido', 'Canal', 'Cliente', 'Medio de pago', 'Subtotal', 'Descuento', 'Envío', 'Total', 'Costo piezas', 'Ganancia bruta']));
  let revenue = 0;
  let cost = 0;
  for (const o of orders) {
    const c = o.items.reduce((a, i) => a + (i.unitCost > 0 ? i.unitCost * i.quantity : Math.round(i.unitPrice * i.quantity * ((100 - margin) / 100))), 0);
    revenue += o.total;
    cost += c;
    lines.push(
      row([fmtDate(o.paidAt!), orderLabel(o.number), SALES_CHANNEL[o.channel], o.shippingName ?? o.customer.fullName, PAYMENT_METHOD[o.paymentMethod], o.subtotal, o.discount, o.shippingCost, o.total, c, o.total - c]),
    );
  }
  lines.push(row(['Total ventas', '', '', '', '', '', '', '', revenue, cost, revenue - cost]), '');

  lines.push(row(['EGRESOS']));
  lines.push(row(['Fecha', 'Categoría', 'Descripción', 'Proveedor', 'Pagado con', 'Valor']));
  let spent = 0;
  let operating = 0;
  for (const e of expenses) {
    spent += e.amount;
    if (e.category !== 'INVENTORY') operating += e.amount;
    lines.push(row([fmtDate(e.date, 'UTC'), EXPENSE_CATEGORY[e.category], e.description, e.supplier, e.sourceAccount, e.amount]));
  }
  lines.push(row(['Total egresos', '', '', '', '', spent]), '');

  lines.push(row(['RESUMEN']));
  lines.push(row(['Ingresos', revenue]));
  lines.push(row(['Costo de las piezas vendidas', cost]));
  lines.push(row(['Ganancia bruta', revenue - cost]));
  lines.push(row(['Gastos del negocio (sin mercancía)', operating]));
  lines.push(row(['Ganancia neta', revenue - cost - operating]));
  lines.push(row([`Piezas sin costo registrado estimadas con ${margin} % de ganancia`]));

  return new Response(`﻿${lines.join('\r\n')}`, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="finanzas-accesorios-rm-${from}-a-${to}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
}
