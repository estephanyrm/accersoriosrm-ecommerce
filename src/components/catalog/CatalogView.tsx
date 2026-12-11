import Link from 'next/link';
import { Suspense } from 'react';
import { parseCatalogFilters } from '@/lib/catalog';
import { getCategories, getPriceBounds, getProducts } from '@/server/catalog';
import { CatalogFilters, MobileFilters, SortSelect } from './CatalogFilters';
import { ProductGrid, ProductGridSkeleton } from './ProductGrid';

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export const CatalogHeader = ({
  title,
  description,
  crumbs,
}: {
  title: string;
  description?: string | null;
  crumbs: { label: string; href?: string }[];
}) => (
  <header className="border-b bg-rm-sand/50">
    <div className="container py-10 md:py-14">
      <nav aria-label="Migas de pan" className="mb-3 text-xs text-muted-foreground">
        <ol className="flex flex-wrap items-center gap-1.5">
          {crumbs.map((crumb, i) => (
            <li key={crumb.label} className="flex items-center gap-1.5">
              {i > 0 && <span aria-hidden>/</span>}
              {crumb.href ? (
                <Link href={crumb.href} className="hover:text-rm-gold">
                  {crumb.label}
                </Link>
              ) : (
                <span aria-current="page">{crumb.label}</span>
              )}
            </li>
          ))}
        </ol>
      </nav>
      <h1 className="animate-fade-up text-4xl md:text-5xl">{title}</h1>
      {description && (
        <p className="mt-3 max-w-xl animate-fade-up text-muted-foreground [animation-delay:120ms]">{description}</p>
      )}
    </div>
  </header>
);

async function CatalogResults({ categorySlug, searchParams }: { categorySlug?: string; searchParams: SearchParams }) {
  const filters = parseCatalogFilters(await searchParams);
  const [products, bounds, categories] = await Promise.all([
    getProducts({ categorySlug, filters }),
    getPriceBounds(categorySlug),
    getCategories(),
  ]);
  const categoryLinks = categories.map(({ slug, name }) => ({ slug, name }));
  const key = categorySlug ?? 'all';

  return (
    <div className="flex gap-10">
      <CatalogFilters key={key} categories={categoryLinks} bounds={bounds} />
      <div className="min-w-0 flex-1">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {products.length} {products.length === 1 ? 'producto' : 'productos'}
          </p>
          <div className="flex items-center gap-2">
            <MobileFilters key={key} categories={categoryLinks} bounds={bounds} />
            <SortSelect />
          </div>
        </div>
        {products.length ? (
          <ProductGrid products={products} />
        ) : (
          <div className="rounded-lg border border-dashed py-20 text-center">
            <p className="font-heading text-xl">No encontramos piezas con esos filtros</p>
            <p className="mt-2 text-sm text-muted-foreground">Prueba quitando algún filtro.</p>
          </div>
        )}
      </div>
    </div>
  );
}

export const CatalogView = ({ categorySlug, searchParams }: { categorySlug?: string; searchParams: SearchParams }) => (
  <div className="container py-10">
    <Suspense
      fallback={
        <div className="flex gap-10">
          <div className="hidden w-56 shrink-0 lg:block" />
          <div className="flex-1 pt-16">
            <ProductGridSkeleton />
          </div>
        </div>
      }
    >
      <CatalogResults categorySlug={categorySlug} searchParams={searchParams} />
    </Suspense>
  </div>
);
