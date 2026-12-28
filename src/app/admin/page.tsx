import { AlertTriangle, ArrowRight, FileCheck2, PackageOpen, Plus, TrendingUp, Warehouse } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader, StatusBadge } from '@/components/admin/PageHeader';
import { buttonVariants } from '@/components/ui/button';
import { OrderStatus, Prisma } from '@/generated/prisma/client';
import { monthStartYMD, startOfDayCO, startOfMonthCO, todayCO } from '@/lib/dates';
import { formatCOP, formatDate } from '@/lib/format';
import { ORDER_STATUS } from '@/lib/labels';
import { ORDERS_TO_FULFIL, ORDERS_WITH_RECEIPT } from '@/server/admin-orders-view';
import { db } from '@/server/db';
import { getFinanceReport } from '@/server/finance';
import { orderLabel } from '@/server/orders';
import { requireStaff } from '@/server/session';

export const metadata: Metadata = { title: 'Resumen' };

const SOLD: OrderStatus[] = [OrderStatus.PAID, OrderStatus.PREPARING, OrderStatus.SHIPPED, OrderStatus.DELIVERED];

export default async function DashboardPage() {
  const { user } = await requireStaff();
  const now = new Date();
  const [today, month, toFulfil, receipts, recent, lowStock] = await Promise.all([
    db.order.aggregate({ where: { status: { in: SOLD }, paidAt: { gte: startOfDayCO(now) } }, _sum: { total: true }, _count: true }),
    db.order.aggregate({ where: { status: { in: SOLD }, paidAt: { gte: startOfMonthCO(now) } }, _sum: { total: true }, _count: true }),
    db.order.count({ where: ORDERS_TO_FULFIL }),
    db.order.count({ where: ORDERS_WITH_RECEIPT }),
    db.order.findMany({
      orderBy: { createdAt: 'desc' },
      take: 8,
      select: { id: true, number: true, status: true, total: true, createdAt: true, shippingName: true, customer: { select: { fullName: true } } },
    }),
    db.$queryRaw<{ id: string; sku: string; name: string; product: string; productId: string; stock: number }[]>(Prisma.sql`
      SELECT v.id, v.sku, v.name, p.name AS product, p.id AS "productId", v.stock
      FROM "ProductVariant" v JOIN "Product" p ON p.id = v."productId"
      WHERE v."isActive" AND p.status = 'ACTIVE' AND v.stock <= v."lowStockThreshold"
      ORDER BY v.stock ASC, p.name LIMIT 8`),
  ]);

  const isAdmin = user.role === 'SUPER_ADMIN';
  const finance = isAdmin ? await getFinanceReport({ from: monthStartYMD(todayCO(now)), to: todayCO(now) }) : null;

  const kpis = [
    ...(finance
      ? [{ label: 'Ganancia neta del mes', value: formatCOP(finance.netProfit), hint: `Margen ${finance.netMargin.toLocaleString('es-CO')} % · ver finanzas`, icon: TrendingUp, href: '/admin/finanzas' }]
      : []),
    { label: 'Ventas de hoy', value: formatCOP(today._sum.total ?? 0), hint: `${today._count} pedidos`, icon: TrendingUp },
    { label: 'Ventas del mes', value: formatCOP(month._sum.total ?? 0), hint: `${month._count} pedidos`, icon: TrendingUp },
    { label: 'Por preparar y enviar', value: toFulfil, hint: 'Pagados o en preparación', icon: PackageOpen, href: '/admin/pedidos?ver=despachar' },
    { label: 'Comprobantes por revisar', value: receipts, hint: 'Pagos manuales', icon: FileCheck2, href: '/admin/pedidos?ver=comprobantes' },
  ];

  return (
    <>
      <PageHeader title={`Hola, ${user.name.split(' ')[0]}`} description={`Resumen al ${formatDate(now, { dateStyle: 'full' })}`}
        actions={
          <>
            <Link href="/admin/inventario" className={buttonVariants({ variant: 'outline', className: 'h-9' })}>
              <Warehouse /> Corregir inventario
            </Link>
            <Link href="/admin/productos/nuevo" className={buttonVariants({ variant: 'outline', className: 'h-9' })}>
              <Plus /> Nuevo producto
            </Link>
            <Link href="/admin/pedidos/nueva-venta" className={buttonVariants({ variant: 'ink', className: 'h-9' })}>
              <Plus /> Nueva venta
            </Link>
          </>
        }
      />
      <div className="space-y-8 p-6 lg:p-10">
        <ul className={`grid gap-4 sm:grid-cols-2 ${finance ? 'xl:grid-cols-5' : 'xl:grid-cols-4'}`}>
          {kpis.map(k => {
            const body = (
              <>
                <div className="flex items-center justify-between text-sm text-muted-foreground">
                  {k.label}
                  <k.icon className="size-4 text-rm-gold" />
                </div>
                <p className="mt-3 font-heading text-3xl">{k.value}</p>
                <p className="mt-1 text-xs text-muted-foreground">{k.hint}</p>
              </>
            );
            return (
              <li key={k.label}>
                {k.href ? (
                  <Link href={k.href} className="block rounded-xl border bg-white p-5 transition-shadow hover:shadow-md">
                    {body}
                  </Link>
                ) : (
                  <div className="rounded-xl border bg-white p-5">{body}</div>
                )}
              </li>
            );
          })}
        </ul>

        <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
          <section className="rounded-xl border bg-white">
            <div className="flex items-center justify-between border-b px-5 py-4">
              <h2 className="text-lg">Últimos pedidos</h2>
              <Link href="/admin/pedidos" className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
                Ver todos <ArrowRight className="size-4" />
              </Link>
            </div>
            {recent.length === 0 ? (
              <p className="p-6 text-sm text-muted-foreground">Todavía no hay pedidos.</p>
            ) : (
              <ul className="divide-y">
                {recent.map(o => (
                  <li key={o.id}>
                    <Link href={`/admin/pedidos/${o.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3 text-sm hover:bg-rm-cream">
                      <span className="w-20 font-medium">{orderLabel(o.number)}</span>
                      <span className="min-w-32 flex-1 truncate">{o.shippingName ?? o.customer.fullName}</span>
                      <StatusBadge {...ORDER_STATUS[o.status]} />
                      <span className="w-24 text-right text-muted-foreground">{formatDate(o.createdAt)}</span>
                      <span className="w-24 text-right font-medium">{formatCOP(o.total)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-xl border bg-white">
            <div className="flex items-center gap-2 border-b px-5 py-4">
              <AlertTriangle className="size-4 text-amber-600" />
              <h2 className="text-lg">Por agotarse</h2>
              <Link href="/admin/inventario" className="ml-auto flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
                Ver inventario <ArrowRight className="size-4" />
              </Link>
            </div>
            {lowStock.length === 0 ? (
              <p className="p-6 text-sm text-muted-foreground">Todo el inventario está por encima del mínimo.</p>
            ) : (
              <ul className="divide-y text-sm">
                {lowStock.map(v => (
                  <li key={v.id}>
                    <Link href={`/admin/inventario?q=${encodeURIComponent(v.sku)}`} className="flex items-center gap-3 px-5 py-3 hover:bg-rm-cream">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{v.product}</p>
                      <p className="text-xs text-muted-foreground">
                        {v.name} · {v.sku}
                      </p>
                    </div>
                    <span className={v.stock === 0 ? 'font-semibold text-destructive' : 'font-semibold text-amber-700'}>
                      {v.stock === 0 ? 'Agotado' : `${v.stock} und.`}
                    </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
