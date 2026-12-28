import { Plus, Search } from 'lucide-react';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { DeleteProductButton } from '@/components/admin/DeleteProductButton';
import { PageHeader, StatusBadge } from '@/components/admin/PageHeader';
import { buttonVariants } from '@/components/ui/button';
import { ProductStatus, type Prisma } from '@/generated/prisma/client';
import { formatCOP } from '@/lib/format';
import { cn } from '@/lib/utils';
import { db } from '@/server/db';
import { requireStaff } from '@/server/session';

export const metadata: Metadata = { title: 'Productos' };

const STATUS = {
  ACTIVE: { label: 'Publicado', tone: 'bg-emerald-100 text-emerald-900' },
  DRAFT: { label: 'Borrador', tone: 'bg-zinc-100 text-zinc-700' },
  ARCHIVED: { label: 'Archivado', tone: 'bg-red-50 text-red-800' },
} satisfies Record<ProductStatus, { label: string; tone: string }>;

export default async function ProductsPage({ searchParams }: PageProps<'/admin/productos'>) {
  await requireStaff(undefined, '/admin/productos');
  const sp = await searchParams;
  const q = typeof sp.q === 'string' ? sp.q.trim().slice(0, 80) : '';
  const categoria = typeof sp.categoria === 'string' ? sp.categoria : undefined;
  const estado = Object.values(ProductStatus).includes(sp.estado as ProductStatus) ? (sp.estado as ProductStatus) : undefined;

  const where: Prisma.ProductWhereInput = {
    ...(estado ? { status: estado } : { status: { not: ProductStatus.ARCHIVED } }),
    ...(categoria && { category: { slug: categoria } }),
    ...(q && {
      OR: [
        { name: { contains: q, mode: 'insensitive' } },
        { slug: { contains: q.toLowerCase() } },
        { variants: { some: { sku: { contains: q.toUpperCase() } } } },
      ],
    }),
  };
  const [products, categories] = await Promise.all([
    db.product.findMany({
      where,
      orderBy: [{ updatedAt: 'desc' }],
      take: 200,
      include: {
        category: { select: { name: true } },
        media: { where: { type: 'IMAGE' }, orderBy: { sortOrder: 'asc' }, take: 1, select: { url: true } },
        variants: { where: { isActive: true }, select: { stock: true, lowStockThreshold: true } },
        _count: { select: { orderItems: true } },
      },
    }),
    db.category.findMany({ orderBy: { sortOrder: 'asc' }, select: { slug: true, name: true } }),
  ]);

  return (
    <>
      <PageHeader
        title="Productos"
        description={`${products.length} productos`}
        actions={
          <Link href="/admin/productos/nuevo" className={buttonVariants({ variant: 'ink' })}>
            <Plus /> Nuevo producto
          </Link>
        }
      />
      <div className="space-y-5 p-6 lg:p-10">
        <form className="flex flex-wrap gap-2" action="/admin/productos">
          <div className="relative w-full sm:w-72">
            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <input name="q" defaultValue={q} placeholder="Nombre o SKU" aria-label="Buscar productos" className="h-10 w-full rounded-lg border bg-white pr-3 pl-9 text-sm" />
          </div>
          <select name="categoria" defaultValue={categoria ?? ''} aria-label="Categoría" className="h-10 rounded-lg border bg-white px-3 text-sm">
            <option value="">Todas las categorías</option>
            {categories.map(c => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
          <select name="estado" defaultValue={estado ?? ''} aria-label="Estado" className="h-10 rounded-lg border bg-white px-3 text-sm">
            <option value="">Publicados y borradores</option>
            <option value="ACTIVE">Publicados</option>
            <option value="DRAFT">Borradores</option>
            <option value="ARCHIVED">Archivados</option>
          </select>
          <button className={buttonVariants({ variant: 'outline', className: 'h-10' })}>Filtrar</button>
        </form>

        <div className="overflow-x-auto rounded-xl border bg-white">
          <table className="w-full text-sm">
            <thead className="border-b bg-rm-cream/60 text-left text-xs tracking-wide text-muted-foreground uppercase">
              <tr>
                <th className="px-4 py-3 font-medium">Producto</th>
                <th className="px-4 py-3 font-medium">Categoría</th>
                <th className="px-4 py-3 font-medium">Estado</th>
                <th className="px-4 py-3 text-right font-medium">Precio</th>
                <th className="px-4 py-3 text-right font-medium">Stock</th>
                <th className="px-4 py-3">
                  <span className="sr-only">Eliminar</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {products.map(p => {
                const stock = p.variants.reduce((s, v) => s + v.stock, 0);
                const low = p.variants.some(v => v.stock <= v.lowStockThreshold);
                return (
                  <tr key={p.id} className="relative hover:bg-rm-cream/50">
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-3">
                        <div className="relative size-11 shrink-0 overflow-hidden rounded-md bg-rm-sand">
                          {p.media[0] && <Image src={p.media[0].url} alt="" fill sizes="44px" className="object-cover" />}
                        </div>
                        <Link href={`/admin/productos/${p.id}`} className="font-medium after:absolute after:inset-0">
                          {p.name}
                        </Link>
                      </div>
                    </td>
                    <td className="px-4 py-2.5 text-muted-foreground">{p.category.name}</td>
                    <td className="px-4 py-2.5">
                      <StatusBadge {...STATUS[p.status]} />
                    </td>
                    <td className="px-4 py-2.5 text-right">{formatCOP(p.price)}</td>
                    <td className={cn('px-4 py-2.5 text-right font-medium', stock === 0 ? 'text-destructive' : low && 'text-amber-700')}>
                      {stock} <span className="text-xs font-normal text-muted-foreground">({p.variants.length} var.)</span>
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      {/* Por encima del enlace que cubre la fila. Uno archivado con ventas ya no se puede eliminar */}
                      {!(p.status === 'ARCHIVED' && p._count.orderItems > 0) && (
                        <span className="relative z-10 inline-flex">
                          <DeleteProductButton id={p.id} name={p.name} hasOrders={p._count.orderItems > 0} />
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {products.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-muted-foreground">
                    No hay productos con estos filtros.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
