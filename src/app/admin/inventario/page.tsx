import { Search } from 'lucide-react';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { PageHeader } from '@/components/admin/PageHeader';
import { StockAdjuster } from '@/components/admin/StockAdjuster';
import { StockEditDialog } from '@/components/admin/StockEditDialog';
import { buttonVariants } from '@/components/ui/button';
import { ProductStatus, type InventoryReason } from '@/generated/prisma/client';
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

const VIEWS = [
  { value: '', label: 'Todos' },
  { value: 'bajo', label: 'Por agotarse' },
  { value: 'agotado', label: 'Agotados' },
] as const;

/** Para buscar sin importar tildes ni mayúsculas */
const plain = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

export default async function InventoryPage({ searchParams }: PageProps<'/admin/inventario'>) {
  await requireStaff(undefined, '/admin/inventario');
  const sp = await searchParams;
  const q = typeof sp.q === 'string' ? sp.q.trim().slice(0, 80) : '';
  const view = VIEWS.find(v => v.value === sp.ver)?.value ?? '';

  const [variants, movements] = await Promise.all([
    db.productVariant.findMany({
      where: { isActive: true, product: { status: { not: ProductStatus.ARCHIVED } } },
      orderBy: [{ product: { name: 'asc' } }, { sortOrder: 'asc' }],
      include: { product: { select: { id: true, name: true, price: true, costPrice: true, media: { where: { type: 'IMAGE' }, orderBy: { sortOrder: 'asc' }, take: 1, select: { url: true } } } } },
    }),
    db.inventoryMovement.findMany({
      orderBy: { createdAt: 'desc' },
      take: 25,
      include: { variant: { select: { sku: true, name: true, product: { select: { name: true } } } }, user: { select: { name: true } } },
    }),
  ]);
  const isOut = (v: (typeof variants)[number]) => v.stock === 0;
  const isLow = (v: (typeof variants)[number]) => v.stock > 0 && v.stock <= v.lowStockThreshold;
  const counts = { '': variants.length, bajo: variants.filter(isLow).length, agotado: variants.filter(isOut).length };
  const search = plain(q);
  const rows = variants
    .filter(v => (view === 'bajo' ? isLow(v) : view === 'agotado' ? isOut(v) : true))
    .filter(v => !search || plain(`${v.product.name} ${v.name} ${v.sku}`).includes(search));
  const href = (ver: string) => {
    const params = new URLSearchParams({ ...(ver && { ver }), ...(q && { q }) }).toString();
    return `/admin/inventario${params ? `?${params}` : ''}`;
  };
  const units = variants.reduce((s, v) => s + v.stock, 0);
  const costValue = variants.reduce((s, v) => s + v.stock * v.product.costPrice, 0);
  const saleValue = variants.reduce((s, v) => s + v.stock * (v.price ?? v.product.price), 0);

  return (
    <>
      <PageHeader title="Inventario" description="¿Hay un número mal? Toca Editar y escribe la cantidad que tienes de verdad." />
      <div className="space-y-6 p-6 lg:p-10">
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            ['Unidades en bodega', units.toLocaleString('es-CO')],
            ['Valor al costo', formatCOP(costValue)],
            ['Valor a precio de venta', formatCOP(saleValue)],
            ['Por agotarse o agotadas', String(counts.bajo + counts.agotado)],
          ].map(([label, value]) => (
            <li key={label} className="rounded-xl border bg-white p-5">
              <p className="text-sm text-muted-foreground">{label}</p>
              <p className="mt-2 font-heading text-2xl">{value}</p>
            </li>
          ))}
        </ul>

        <div className="flex flex-wrap items-center gap-3">
          <nav aria-label="Filtrar inventario" className="flex flex-wrap gap-1.5">
            {VIEWS.map(v => (
              <Link
                key={v.value}
                href={href(v.value)}
                aria-current={view === v.value ? 'page' : undefined}
                className={cn(
                  'rounded-full border px-3 py-1.5 text-sm transition-colors',
                  view === v.value ? 'border-rm-navy bg-rm-navy text-white' : 'bg-white hover:border-rm-navy/40',
                )}
              >
                {v.label} <span className="ml-1 opacity-60">{counts[v.value]}</span>
              </Link>
            ))}
          </nav>
          <form className="flex w-full gap-2 sm:ml-auto sm:w-auto" action="/admin/inventario">
            {view && <input type="hidden" name="ver" value={view} />}
            <div className="relative flex-1 sm:w-72">
              <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <input name="q" defaultValue={q} placeholder="Producto o SKU" aria-label="Buscar en inventario" className="h-10 w-full rounded-lg border bg-white pr-3 pl-9 text-sm" />
            </div>
            <button className={buttonVariants({ variant: 'outline', className: 'h-10' })}>Buscar</button>
          </form>
        </div>

        <div className="overflow-x-auto rounded-xl border bg-white">
          <table className="w-full text-sm">
            <thead className="border-b bg-rm-cream/60 text-left text-xs tracking-wide text-muted-foreground uppercase">
              <tr>
                <th className="px-3 py-3 font-medium sm:px-4">Producto</th>
                <th className="px-2 py-3 text-right font-medium sm:px-4">Stock</th>
                <th className="px-4 py-3 text-right font-medium max-md:hidden">Avisar en</th>
                <th className="px-4 py-3 text-right font-medium max-xl:hidden">Sumar o restar</th>
                <th className="px-3 py-3 text-right font-medium sm:px-4">Corregir</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {rows.map(v => {
                const label = `${v.product.name} · ${v.name}`;
                const photo = v.imageUrl ?? v.product.media[0]?.url;
                return (
                  <tr key={v.id} className={cn((isLow(v) || isOut(v)) && 'bg-amber-50/60')}>
                    <td className="px-3 py-2 sm:px-4">
                      <div className="flex items-center gap-3">
                        <div className="relative size-11 shrink-0 overflow-hidden rounded-md bg-rm-sand">
                          {photo && <Image src={photo} alt="" fill sizes="44px" className="object-cover" />}
                        </div>
                        <div className="min-w-0">
                          <Link href={`/admin/productos/${v.product.id}`} className="font-medium hover:underline">
                            {v.product.name}
                          </Link>
                          <span className="block text-xs text-muted-foreground">
                            {v.name} <span className="font-mono max-sm:hidden">· {v.sku}</span>
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className={cn('px-2 py-2 text-right text-base font-semibold sm:px-4', isOut(v) ? 'text-destructive' : isLow(v) && 'text-amber-700')}>{v.stock}</td>
                    <td className="px-4 py-2 text-right text-muted-foreground max-md:hidden">{v.lowStockThreshold}</td>
                    <td className="px-4 py-2 max-xl:hidden">
                      <StockAdjuster variantId={v.id} label={label} />
                    </td>
                    <td className="px-3 py-2 text-right sm:px-4">
                      <StockEditDialog variantId={v.id} label={label} stock={v.stock} lowStockThreshold={v.lowStockThreshold} />
                    </td>
                  </tr>
                );
              })}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center text-muted-foreground">
                    No hay piezas con este filtro.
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
