import type { Metadata } from 'next';
import { CouponActiveSwitch, CouponDialog, CouponRowActions } from '@/components/admin/CouponDialog';
import { EmptyRow } from '@/components/admin/fields';
import { tableHeadClass, thClass } from '@/components/admin/table-styles';
import { PageHeader, StatusBadge } from '@/components/admin/PageHeader';
import { type Coupon, OrderStatus, Role } from '@/generated/prisma/client';
import { todayCO } from '@/lib/dates';
import { formatCOP, formatDate } from '@/lib/format';
import { db } from '@/server/db';
import { requireStaff } from '@/server/session';

export const metadata: Metadata = { title: 'Cupones' };

const statusOf = (c: Coupon, now: Date) => {
  if (!c.isActive) return { label: 'Inactivo', tone: 'bg-zinc-100 text-zinc-700' };
  if (c.endsAt && c.endsAt < now) return { label: 'Vencido', tone: 'bg-red-100 text-red-900' };
  if (c.usageLimit != null && c.usageCount >= c.usageLimit) return { label: 'Agotado', tone: 'bg-amber-100 text-amber-900' };
  if (c.startsAt && c.startsAt > now) return { label: 'Programado', tone: 'bg-sky-100 text-sky-900' };
  return { label: 'Vigente', tone: 'bg-emerald-100 text-emerald-900' };
};

const discountOf = (c: Coupon) =>
  c.type === 'PERCENTAGE' ? `${c.value} %` : c.type === 'FIXED_AMOUNT' ? formatCOP(c.value) : 'Envío gratis';

/** Fecha guardada (inicio/fin del día en Colombia) → AAAA-MM-DD para el formulario */
const toYMD = (date: Date | null) => (date ? todayCO(date) : '');

export default async function CouponsPage() {
  await requireStaff([Role.SUPER_ADMIN], '/admin/cupones');
  const now = new Date();
  const [coupons, sales] = await Promise.all([
    db.coupon.findMany({ orderBy: [{ isActive: 'desc' }, { createdAt: 'desc' }] }),
    db.order.groupBy({
      by: ['couponId'],
      where: { couponId: { not: null }, status: { notIn: [OrderStatus.CANCELLED, OrderStatus.PENDING_PAYMENT] } },
      _sum: { total: true, discount: true },
      _count: true,
    }),
  ]);
  const salesBy = new Map(sales.map(s => [s.couponId, s]));
  const today = todayCO(now);

  return (
    <>
      <PageHeader title="Cupones" description="Códigos de descuento para campañas, fechas especiales o clientas frecuentes." actions={<CouponDialog today={today} />} />
      <div className="p-6 lg:p-10">
        <div className="overflow-x-auto rounded-xl border bg-white">
          <table className="w-full text-sm">
            <thead className={tableHeadClass}>
              <tr>
                <th className={thClass}>Código</th>
                <th className={thClass}>Descuento</th>
                <th className={thClass}>Condiciones</th>
                <th className={thClass}>Usos</th>
                <th className={`${thClass} text-right`}>Ventas con el cupón</th>
                <th className={thClass}>Estado</th>
                <th className="px-4 py-3">
                  <span className="sr-only">Acciones</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {coupons.map(c => {
                const status = statusOf(c, now);
                const s = salesBy.get(c.id);
                const conditions = [
                  c.minSubtotal > 0 && `Desde ${formatCOP(c.minSubtotal)}`,
                  c.firstOrderOnly && 'Solo primera compra',
                  c.startsAt && c.startsAt > now && `Empieza ${formatDate(c.startsAt)}`,
                  c.endsAt && `Hasta ${formatDate(c.endsAt)}`,
                ].filter(Boolean);
                return (
                  <tr key={c.id} className="hover:bg-rm-cream/40">
                    <td className="px-4 py-3">
                      <span className="font-mono font-medium tracking-wider">{c.code}</span>
                      {c.description && <span className="block text-xs text-muted-foreground">{c.description}</span>}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">{discountOf(c)}</td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">{conditions.length ? conditions.join(' · ') : 'Sin condiciones'}</td>
                    <td className="px-4 py-3 whitespace-nowrap tabular-nums">
                      {c.usageCount}
                      {c.usageLimit != null && <span className="text-muted-foreground"> / {c.usageLimit}</span>}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap tabular-nums">
                      {s ? (
                        <>
                          {formatCOP(s._sum.total ?? 0)}
                          <span className="block text-xs text-muted-foreground">
                            {s._count} {s._count === 1 ? 'pedido' : 'pedidos'} · {formatCOP(s._sum.discount ?? 0)} descontado
                          </span>
                        </>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <CouponActiveSwitch id={c.id} code={c.code} isActive={c.isActive} />
                        <StatusBadge {...status} />
                      </div>
                    </td>
                    <td className="px-2 py-2">
                      <CouponRowActions
                        today={today}
                        coupon={{
                          id: c.id,
                          code: c.code,
                          description: c.description ?? '',
                          type: c.type,
                          value: c.type === 'FREE_SHIPPING' ? '' : String(c.value),
                          minSubtotal: c.minSubtotal ? String(c.minSubtotal) : '',
                          startsAt: toYMD(c.startsAt),
                          endsAt: toYMD(c.endsAt),
                          usageLimit: c.usageLimit != null ? String(c.usageLimit) : '',
                          firstOrderOnly: c.firstOrderOnly,
                          isActive: c.isActive,
                        }}
                      />
                    </td>
                  </tr>
                );
              })}
              {coupons.length === 0 && <EmptyRow colSpan={7}>Todavía no hay cupones. Crea uno para tu próxima campaña.</EmptyRow>}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
