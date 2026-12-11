import { Search } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader } from '@/components/admin/PageHeader';
import { StockAdjuster } from '@/components/admin/StockAdjuster';
import { buttonVariants } from '@/components/ui/button';
import { ProductStatus, type InventoryReason, type Prisma } from '@/generated/prisma/client';
import { formatCOP, formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';
import { db } from '@/server/db';
import { requireStaff } from '@/server/session';

export const metadata: Metadata = { title: 'Inventario' };

const REASON: Record<InventoryReason, string> = {
  RESTOCK: 'Entrada',
  SALE: 'Venta',
  MANUAL_ADJUSTMENT: 'Ajuste',
  RETURN: 'Devolución',
  CANCELLATION: 'Cancelación',
};

export default async function InventoryPage({ searchParams }: PageProps<'/admin/inventario'>) {
  await requireStaff(undefined, '/admin/inventario');
  const sp = await searchParams;
  const q = typeof sp.q === 'string' ? sp.q.trim().slice(0, 80) : '';
  const onlyLow = sp.critico === '1';

  const where: Prisma.ProductVariantWhereInput = {
    isActive: true,
    product: { status: { not: ProductStatus.ARCHIVED } },
    ...(q && { OR: [{ sku: { contains: q.toUpperCase() } }, { product: { name: { contains: q, mode: 'insensitive' } } }] }),
  };
  const [variants, movements] = await Promise.all([
    db.productVariant.findMany({
      where,
      orderBy: [{ product: { name: 'asc' } }, { sortOrder: 'asc' }],
      include: { product: { select: { id: true, name: true, price: true, costPrice: true } } },
    }),
    db.inventoryMovement.findMany({
      orderBy: { createdAt: 'desc' },
      take: 25,
      include: { variant: { select: { sku: true, name: true, product: { select: { name: true } } } }, user: { select: { name: true } } },
    }),
  ]);
  const rows = onlyLow ? variants.filter(v => v.stock <= v.lowStockThreshold) : variants;
  const lowCount = variants.filter(v => v.stock <= v.lowStockThreshold).length;
  const units = variants.reduce((s, v) => s + v.stock, 0);
  const costValue = variants.reduce((s, v) => s + v.stock * v.product.costPrice, 0);
  const saleValue = variants.reduce((s, v) => s + v.stock * (v.price ?? v.product.price), 0);

  return (
    <>
      <PageHeader title="Inventario" description="Stock por variante, entradas de mercancía y movimientos." />
      <div className="space-y-6 p-6 lg:p-10">
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            ['Unidades en bodega', units.toLocaleString('es-CO')],
            ['Valor al costo', formatCOP(costValue)],
            ['Valor a precio de venta', formatCOP(saleValue)],
            ['Variantes en stock crítico', String(lowCount)],
          ].map(([label, value]) => (
            <li key={label} className="rounded-xl border bg-white p-5">
              <p className="text-sm text-muted-foreground">{label}</p>
              <p className="mt-2 font-heading text-2xl">{value}</p>
            </li>
          ))}
        </ul>

        <form className="flex flex-wrap items-center gap-2" action="/admin/inventario">
          <div className="relative w-full sm:w-72">
            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <input name="q" defaultValue={q} placeholder="Producto o SKU" aria-label="Buscar en inventario" className="h-10 w-full rounded-lg border bg-white pr-3 pl-9 text-sm" />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="critico" value="1" defaultChecked={onlyLow} className="size-4 accent-rm-gold" /> Solo stock crítico
          </label>
          <button className={buttonVariants({ variant: 'outline', className: 'h-10' })}>Filtrar</button>
        </form>

        <div className="overflow-x-auto rounded-xl border bg-white">
          <table className="w-full text-sm">
            <thead className="border-b bg-rm-cream/60 text-left text-xs tracking-wide text-muted-foreground uppercase">
              <tr>
                <th className="px-4 py-3 font-medium">Producto</th>
                <th className="px-4 py-3 font-medium">SKU</th>
                <th className="px-4 py-3 text-right font-medium">Stock</th>
                <th className="px-4 py-3 text-right font-medium">Mínimo</th>
                <th className="px-4 py-3 text-right font-medium">Entrada / ajuste</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {rows.map(v => (
                <tr key={v.id} className={cn(v.stock <= v.lowStockThreshold && 'bg-amber-50/60')}>
                  <td className="px-4 py-2">
                    <Link href={`/admin/productos/${v.product.id}`} className="font-medium hover:underline">
                      {v.product.name}
                    </Link>
                    <span className="block text-xs text-muted-foreground">{v.name}</span>
                  </td>
                  <td className="px-4 py-2 font-mono text-xs">{v.sku}</td>
                  <td className={cn('px-4 py-2 text-right font-semibold', v.stock === 0 ? 'text-destructive' : v.stock <= v.lowStockThreshold && 'text-amber-700')}>
                    {v.stock}
                  </td>
                  <td className="px-4 py-2 text-right text-muted-foreground">{v.lowStockThreshold}</td>
                  <td className="px-4 py-2">
                    <StockAdjuster variantId={v.id} label={`${v.product.name} · ${v.name}`} />
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center text-muted-foreground">
                    Sin resultados.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <section className="rounded-xl border bg-white">
          <h2 className="border-b px-5 py-4 text-lg">Últimos movimientos</h2>
          <ul className="divide-y text-sm">
            {movements.map(m => (
              <li key={m.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-2.5">
                <span className={cn('w-12 text-right font-semibold', m.quantity > 0 ? 'text-emerald-700' : 'text-destructive')}>
                  {m.quantity > 0 ? `+${m.quantity}` : m.quantity}
                </span>
                <span className="w-24 text-muted-foreground">{REASON[m.reason]}</span>
                <span className="min-w-40 flex-1">
                  {m.variant.product.name} · {m.variant.name}
                  {m.note && <span className="text-muted-foreground"> — {m.note}</span>}
                </span>
                <span className="text-xs text-muted-foreground">
                  {formatDate(m.createdAt, { dateStyle: 'medium', timeStyle: 'short' })}
                  {m.user && ` · ${m.user.name}`}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
