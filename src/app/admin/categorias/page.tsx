import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { CategoryDialog, CategoryRowActions } from '@/components/admin/CategoryDialog';
import { EmptyRow } from '@/components/admin/fields';
import { tableHeadClass, thClass } from '@/components/admin/table-styles';
import { PageHeader, StatusBadge } from '@/components/admin/PageHeader';
import { ProductStatus } from '@/generated/prisma/client';
import { db } from '@/server/db';
import { requireStaff } from '@/server/session';

export const metadata: Metadata = { title: 'Categorías' };

export default async function CategoriesPage() {
  await requireStaff(undefined, '/admin/categorias');
  const [categories, active] = await Promise.all([
    db.category.findMany({ orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }], include: { _count: { select: { products: true } } } }),
    db.product.groupBy({ by: ['categoryId'], where: { status: ProductStatus.ACTIVE }, _count: true }),
  ]);
  const published = new Map(active.map(a => [a.categoryId, a._count]));

  return (
    <>
      <PageHeader title="Categorías" description="Organiza la tienda: el orden de esta lista es el orden del menú y de la página de inicio." actions={<CategoryDialog />} />
      <div className="p-6 lg:p-10">
        <div className="overflow-x-auto rounded-xl border bg-white">
          <table className="w-full text-sm">
            <thead className={tableHeadClass}>
              <tr>
                <th className={thClass}>Categoría</th>
                <th className={thClass}>Productos</th>
                <th className={thClass}>Estado</th>
                <th className="px-4 py-3">
                  <span className="sr-only">Acciones</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {categories.map((c, i) => (
                <tr key={c.id} className="hover:bg-rm-cream/40">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <span className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-rm-navy">
                        {c.image ? (
                          <Image src={c.image} alt="" fill sizes="48px" className="object-cover" />
                        ) : (
                          <span className="grid size-full place-items-center font-swash text-lg text-rm-gold/50">RM</span>
                        )}
                      </span>
                      <span className="min-w-0">
                        <span className="block font-medium">{c.name}</span>
                        <a href={`/${c.slug}`} target="_blank" rel="noreferrer" className="text-xs text-muted-foreground hover:text-foreground">
                          /{c.slug} ↗
                        </a>
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <Link href={`/admin/productos?categoria=${c.slug}`} className="hover:underline">
                      {published.get(c.id) ?? 0} publicados
                    </Link>
                    <span className="block text-xs text-muted-foreground">{c._count.products} en total</span>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge label={c.isActive ? 'Visible' : 'Oculta'} tone={c.isActive ? 'bg-emerald-100 text-emerald-900' : 'bg-zinc-100 text-zinc-700'} />
                  </td>
                  <td className="px-2 py-2">
                    <CategoryRowActions
                      isFirst={i === 0}
                      isLast={i === categories.length - 1}
                      category={{
                        id: c.id,
                        name: c.name,
                        slug: c.slug,
                        description: c.description ?? '',
                        image: c.image,
                        seoTitle: c.seoTitle ?? '',
                        seoDescription: c.seoDescription ?? '',
                        isActive: c.isActive,
                      }}
                    />
                  </td>
                </tr>
              ))}
              {categories.length === 0 && <EmptyRow colSpan={4}>Todavía no hay categorías. Crea la primera para organizar tus productos.</EmptyRow>}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
