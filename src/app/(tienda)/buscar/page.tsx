import type { Metadata } from 'next';
import { Suspense } from 'react';
import { CatalogHeader } from '@/components/catalog/CatalogView';
import { ProductGrid, ProductGridSkeleton } from '@/components/catalog/ProductGrid';
import { searchProducts } from '@/server/catalog';

export const metadata: Metadata = { title: 'Buscar', robots: { index: false } };

async function Results({ searchParams }: { searchParams: PageProps<'/buscar'>['searchParams'] }) {
  const { q } = await searchParams;
  const query = typeof q === 'string' ? q.slice(0, 80) : '';
  const products = await searchProducts(query, 48);

  return (
    <>
      <p className="mb-6 text-sm text-muted-foreground">
        {query ? `${products.length} resultados para “${query}”` : 'Escribe qué estás buscando.'}
      </p>
      {products.length > 0 && <ProductGrid products={products} />}
    </>
  );
}

export default function SearchPage({ searchParams }: PageProps<'/buscar'>) {
  return (
    <main className="flex-1">
      <CatalogHeader title="Resultados de búsqueda" crumbs={[{ label: 'Inicio', href: '/' }, { label: 'Buscar' }]} />
      <div className="container py-10">
        <Suspense fallback={<ProductGridSkeleton />}>
          <Results searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
