import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CatalogHeader, CatalogView } from '@/components/catalog/CatalogView';
import { getCategories, getCategoryBySlug } from '@/server/catalog';

export async function generateStaticParams() {
  const categories = await getCategories();
  // Cache Components exige al menos un resultado: con la base vacía (primer
  // despliegue) se usa un marcador que responde 404; las demás rutas se
  // generan bajo demanda.
  if (categories.length === 0) return [{ categoria: '_vacio' }];
  return categories.map(c => ({ categoria: c.slug }));
}

export async function generateMetadata({ params }: PageProps<'/[categoria]'>): Promise<Metadata> {
  const { categoria } = await params;
  const category = await getCategoryBySlug(categoria);
  if (!category) return {};
  return {
    title: category.seoTitle ?? category.name,
    description: category.seoDescription ?? category.description ?? undefined,
    alternates: { canonical: `/${category.slug}` },
  };
}

export default async function CategoryPage({ params, searchParams }: PageProps<'/[categoria]'>) {
  const { categoria } = await params;
  const category = await getCategoryBySlug(categoria);
  if (!category) notFound();

  return (
    <main className="flex-1">
      <CatalogHeader
        title={category.name}
        description={category.description}
        crumbs={[{ label: 'Inicio', href: '/' }, { label: 'Tienda', href: '/tienda' }, { label: category.name }]}
      />
      <CatalogView categorySlug={category.slug} searchParams={searchParams} />
    </main>
  );
}
