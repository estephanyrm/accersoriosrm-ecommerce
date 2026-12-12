import type { MetadataRoute } from 'next';
import { cacheLife, cacheTag } from 'next/cache';
import { CACHE_TAGS } from '@/server/catalog';
import { SITE_URL } from '@/lib/site';
import { db } from '@/server/db';

/** Mapa del sitio: páginas fijas, categorías y productos publicados. Se regenera al editar el catálogo. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  'use cache';
  cacheLife('hours');
  cacheTag(CACHE_TAGS.catalog, CACHE_TAGS.categories);

  const [categories, products] = await Promise.all([
    db.category.findMany({ select: { slug: true, updatedAt: true } }),
    db.product.findMany({ where: { status: 'ACTIVE' }, select: { slug: true, updatedAt: true } }),
  ]);

  const page = (path: string, priority: number, lastModified?: Date): MetadataRoute.Sitemap[number] => ({
    url: `${SITE_URL}${path}`,
    lastModified,
    priority,
  });

  return [
    page('/', 1),
    page('/tienda', 0.9),
    page('/nosotros', 0.5),
    ...categories.map(c => page(`/${c.slug}`, 0.8, c.updatedAt)),
    ...products.map(p => page(`/producto/${p.slug}`, 0.7, p.updatedAt)),
    page('/legal/terminos', 0.2),
    page('/legal/privacidad', 0.2),
    page('/legal/cambios-y-devoluciones', 0.2),
  ];
}
