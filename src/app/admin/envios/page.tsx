import type { Metadata } from 'next';
import { EmptyRow } from '@/components/admin/fields';
import { tableHeadClass, thClass } from '@/components/admin/table-styles';
import { PageHeader, StatusBadge } from '@/components/admin/PageHeader';
import { ShippingZoneDialog, ShippingZoneRowActions } from '@/components/admin/ShippingZoneDialog';
import { formatCOP } from '@/lib/format';
import { db } from '@/server/db';
import { requireStaff } from '@/server/session';

export const metadata: Metadata = { title: 'Envíos' };

export default async function ShippingPage() {
  await requireStaff(undefined, '/admin/envios');
  const zones = await db.shippingZone.findMany();
  // Primero las ciudades, luego cada departamento y al final el resto del país
  const sorted = zones.sort((a, b) => {
    if (a.department === '*') return 1;
    if (b.department === '*') return -1;
    return a.department.localeCompare(b.department, 'es') || (a.city ? 0 : 1) - (b.city ? 0 : 1) || (a.city ?? '').localeCompare(b.city ?? '', 'es');
  });
  const hasDefault = zones.some(z => z.department === '*' && z.isActive);

  return (
    <>
      <PageHeader title="Envíos" description="Lo que cobras por llevar cada pedido. La tienda busca primero la ciudad, luego el departamento y por último el resto del país." actions={<ShippingZoneDialog />} />
      <div className="space-y-4 p-6 lg:p-10">
        {!hasDefault && (
          <p role="alert" className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            Falta la tarifa para el <strong>resto del país</strong>. Sin ella, las clientas de ciudades sin tarifa no pueden terminar su compra.
          </p>
        )}
        <div className="overflow-x-auto rounded-xl border bg-white">
          <table className="w-full text-sm">
            <thead className={tableHeadClass}>
              <tr>
                <th className={thClass}>Destino</th>
                <th className={`${thClass} text-right`}>Costo</th>
                <th className={`${thClass} text-right`}>Gratis desde</th>
                <th className={thClass}>Entrega</th>
                <th className={thClass}>Estado</th>
                <th className="px-4 py-3">
                  <span className="sr-only">Acciones</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {sorted.map(z => {
                const label = z.department === '*' ? 'Resto del país' : z.city ? `${z.city}, ${z.department}` : `Todo ${z.department}`;
                return (
                  <tr key={z.id} className="hover:bg-rm-cream/40">
                    <td className="px-4 py-3">
                      <span className="font-medium">{label}</span>
                      {z.department === '*' && <span className="block text-xs text-muted-foreground">Se usa donde no hay otra tarifa</span>}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">{z.price === 0 ? 'Gratis' : formatCOP(z.price)}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-muted-foreground">{z.freeFrom != null ? formatCOP(z.freeFrom) : '—'}</td>
                    <td className="px-4 py-3 whitespace-nowrap">{z.estimatedDays}</td>
                    <td className="px-4 py-3">
                      <StatusBadge label={z.isActive ? 'Activa' : 'Inactiva'} tone={z.isActive ? 'bg-emerald-100 text-emerald-900' : 'bg-zinc-100 text-zinc-700'} />
                    </td>
                    <td className="px-2 py-2">
                      <ShippingZoneRowActions
                        label={label}
                        zone={{
                          id: z.id,
                          department: z.department,
                          city: z.city ?? '',
                          price: String(z.price),
                          freeFrom: z.freeFrom != null ? String(z.freeFrom) : '',
                          estimatedDays: z.estimatedDays,
                          isActive: z.isActive,
                        }}
                      />
                    </td>
                  </tr>
                );
              })}
              {zones.length === 0 && <EmptyRow colSpan={6}>Todavía no hay tarifas de envío.</EmptyRow>}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-muted-foreground">
          El costo se calcula al momento del pago; los pedidos ya creados conservan lo que se cobró.
        </p>
      </div>
    </>
  );
}
