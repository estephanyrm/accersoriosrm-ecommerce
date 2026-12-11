import type { Metadata } from 'next';
import { CatalogHeader, CatalogView } from '@/components/catalog/CatalogView';

export const metadata: Metadata = {
  title: 'Tienda',
  description: 'Todo el catálogo de Accesorios RM: anillos, aretes, collares, earcuffs y pulseras.',
  alternates: { canonical: '/tienda' },
};

export default function ShopPage({ searchParams }: PageProps<'/tienda'>) {
  return (
    <main className="flex-1">
      <CatalogHeader
        title="Tienda"
        description="Todas nuestras piezas en un solo lugar."
        crumbs={[{ label: 'Inicio', href: '/' }, { label: 'Tienda' }]}
      />
      <CatalogView searchParams={searchParams} />
    </main>
  );
}
