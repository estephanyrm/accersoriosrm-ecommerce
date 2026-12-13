import type { Metadata } from 'next';
import Image from 'next/image';
import { EmptyRow } from '@/components/admin/fields';
import { PageHeader, StatusBadge } from '@/components/admin/PageHeader';
import { ShopLookDialog, ShopLookRowActions } from '@/components/admin/ShopLookDialog';
import { tableHeadClass, thClass } from '@/components/admin/table-styles';
import { getPickerProducts } from '@/server/admin-picker';
import { db } from '@/server/db';
import { requireStaff } from '@/server/session';

export const metadata: Metadata = { title: 'Looks' };

export default async function LooksPage() {
  await requireStaff(undefined, '/admin/looks');
  const [looks, products] = await Promise.all([
    db.shopLook.findMany({
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      include: {
        products: {
          orderBy: { sortOrder: 'asc' },
          select: { product: { select: { id: true, name: true, status: true, category: { select: { isActive: true } } } } },
        },
      },
    }),
    getPickerProducts(),
  ]);
  const shown = looks.filter(l => l.isActive).length;

  return (
    <>
      <PageHeader
        title="Looks"
        description="La sección «Compra el look» de la página de inicio: fotos con las piezas que lleva cada modelo. Se muestran los looks activos, en este orden."
        actions={<ShopLookDialog products={products} />}
      />
      <div className="space-y-4 p-6 lg:p-10">
        {looks.length === 0 && (
          <p role="status" className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            Todavía no has creado looks: la página de inicio muestra los 3 looks de fábrica. Cuando crees el primero, solo se mostrarán los que
            tengas aquí.
          </p>
        )}
        {looks.length > 0 && shown === 0 && (
          <p role="status" className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            No hay looks activos: la sección «Compra el look» no aparece en la página de inicio.
          </p>
        )}
        <div className="overflow-x-auto rounded-xl border bg-white">
          <table className="w-full text-sm">
            <thead className={tableHeadClass}>
              <tr>
                <th className={thClass}>Look</th>
                <th className={thClass}>Piezas</th>
                <th className={thClass}>Estado</th>
                <th className="px-4 py-3">
                  <span className="sr-only">Acciones</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {looks.map((l, i) => (
                <tr key={l.id} className="hover:bg-rm-cream/40">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <span className="relative h-16 w-13 shrink-0 overflow-hidden rounded-md bg-rm-sand">
                        <Image src={l.imageUrl} alt="" fill sizes="52px" className="object-cover" />
                      </span>
                      <span className="line-clamp-2 max-w-xs text-xs text-muted-foreground">{l.alt}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <ul className="space-y-0.5 text-xs">
                      {l.products.map(({ product: p }) => {
                        const live = p.status === 'ACTIVE' && p.category.isActive;
                        return (
                          <li key={p.id} className={live ? undefined : 'text-amber-700'}>
                            {p.name}
                            {!live && ' (no publicado)'}
                          </li>
                        );
                      })}
                    </ul>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge
                      label={l.isActive ? 'En la página de inicio' : 'Inactivo'}
                      tone={l.isActive ? 'bg-emerald-100 text-emerald-900' : 'bg-zinc-100 text-zinc-700'}
                    />
                  </td>
                  <td className="px-2 py-2">
                    <ShopLookRowActions
                      isFirst={i === 0}
                      isLast={i === looks.length - 1}
                      products={products}
                      look={{ id: l.id, imageUrl: l.imageUrl, alt: l.alt, isActive: l.isActive, productIds: l.products.map(p => p.product.id) }}
                    />
                  </td>
                </tr>
              ))}
              {looks.length === 0 && <EmptyRow colSpan={4}>Todavía no hay looks.</EmptyRow>}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
