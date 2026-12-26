import 'server-only';
import { cacheLife, cacheTag } from 'next/cache';
import type { Prisma } from '@/generated/prisma/client';
import { MetalFinish, ProductStatus } from '@/generated/prisma/client';
import type { CatalogFilters, ProductCardData } from '@/lib/catalog';
import { DEFAULT_LOOKS } from '@/lib/default-looks';
import { db } from './db';

/** Etiquetas de caché: el panel de administración las invalida al guardar cambios */
export const CACHE_TAGS = {
  catalog: 'catalog',
  categories: 'categories',
  product: (slug: string) => `product:${slug}`,
  hero: 'hero',
  looks: 'looks',
} as const;

const cardSelect = {
  id: true,
  slug: true,
  name: true,
  price: true,
  compareAtPrice: true,
  isNewArrival: true,
  isOnSale: true,
  category: { select: { name: true } },
  media: { where: { type: 'IMAGE' }, orderBy: { sortOrder: 'asc' }, take: 2, select: { url: true, alt: true } },
  variants: {
    where: { isActive: true },
    orderBy: { sortOrder: 'asc' },
    select: { id: true, price: true, stock: true },
  },
} satisfies Prisma.ProductSelect;

type CardRow = Prisma.ProductGetPayload<{ select: typeof cardSelect }>;

const toCard = (p: CardRow): ProductCardData => {
  const prices = p.variants.map(v => v.price ?? p.price);
  const minPrice = prices.length ? Math.min(...prices) : p.price;
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    price: minPrice,
    compareAtPrice: p.compareAtPrice,
    hasPriceRange: new Set(prices).size > 1,
    images: p.media.map(m => ({ url: m.url, alt: m.alt ?? p.name })),
    categoryName: p.category.name,
    isNewArrival: p.isNewArrival,
    isOnSale: p.isOnSale || (p.compareAtPrice ?? 0) > minPrice,
    inStock: p.variants.some(v => v.stock > 0),
    defaultVariantId: p.variants.length === 1 ? p.variants[0].id : null,
    defaultVariantStock: p.variants.length === 1 ? p.variants[0].stock : 0,
  };
};

const publishedWhere = { status: ProductStatus.ACTIVE, category: { isActive: true } } satisfies Prisma.ProductWhereInput;

export async function getCategories() {
  'use cache';
  cacheLife('days');
  cacheTag(CACHE_TAGS.categories);

  return db.category.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: 'asc' },
    select: { id: true, slug: true, name: true, description: true, image: true, seoTitle: true, seoDescription: true },
  });
}

export async function getCategoryBySlug(slug: string) {
  const categories = await getCategories();
  return categories.find(c => c.slug === slug) ?? null;
}

export async function getProducts({
  categorySlug,
  filters = {},
}: {
  categorySlug?: string;
  filters?: CatalogFilters;
}) {
  'use cache';
  cacheLife('hours');
  cacheTag(CACHE_TAGS.catalog);

  const where: Prisma.ProductWhereInput = {
    ...publishedWhere,
    ...(categorySlug && { category: { slug: categorySlug, isActive: true } }),
    ...(filters.acabado?.length && { finish: { in: filters.acabado as MetalFinish[] } }),
    ...((filters.min !== undefined || filters.max !== undefined) && {
      price: { gte: filters.min, lte: filters.max },
    }),
    ...(filters.stock && { variants: { some: { isActive: true, stock: { gt: 0 } } } }),
  };

  const orderBy: Prisma.ProductOrderByWithRelationInput[] =
    filters.orden === 'precio-asc'
      ? [{ price: 'asc' }]
      : filters.orden === 'precio-desc'
        ? [{ price: 'desc' }]
        : filters.orden === 'novedades'
          ? [{ createdAt: 'desc' }]
          : [{ isBestSeller: 'desc' }, { isNewArrival: 'desc' }, { createdAt: 'desc' }];

  const rows = await db.product.findMany({ where, orderBy, select: cardSelect });
  return rows.map(toCard);
}

export async function getPriceBounds(categorySlug?: string) {
  'use cache';
  cacheLife('hours');
  cacheTag(CACHE_TAGS.catalog);

  const { _min, _max } = await db.product.aggregate({
    where: { ...publishedWhere, ...(categorySlug && { category: { slug: categorySlug } }) },
    _min: { price: true },
    _max: { price: true },
  });
  return { min: _min.price ?? 0, max: _max.price ?? 0 };
}

export type Showcase = 'bestSellers' | 'newArrivals' | 'onSale';

export async function getShowcase(kind: Showcase, take = 8) {
  'use cache';
  cacheLife('hours');
  cacheTag(CACHE_TAGS.catalog);

  const flag = { bestSellers: 'isBestSeller', newArrivals: 'isNewArrival', onSale: 'isOnSale' }[kind];
  const rows = await db.product.findMany({
    where: { ...publishedWhere, [flag]: true },
    orderBy: { updatedAt: 'desc' },
    take,
    select: cardSelect,
  });
  return rows.map(toCard);
}

export async function getPublishedProductSlugs() {
  return db.product.findMany({
    where: publishedWhere,
    select: { slug: true, updatedAt: true, category: { select: { slug: true } } },
  });
}

export async function getProductBySlug(slug: string) {
  'use cache';
  cacheLife('hours');
  cacheTag(CACHE_TAGS.catalog, CACHE_TAGS.product(slug));

  const product = await db.product.findFirst({
    where: { slug, ...publishedWhere },
    select: {
      id: true,
      slug: true,
      name: true,
      description: true,
      finish: true,
      material: true,
      price: true,
      compareAtPrice: true,
      features: true,
      careInstructions: true,
      sizeGuide: true,
      deliveryInfo: true,
      isNewArrival: true,
      seoTitle: true,
      seoDescription: true,
      categoryId: true,
      category: { select: { name: true, slug: true } },
      media: { orderBy: { sortOrder: 'asc' }, select: { id: true, type: true, url: true, alt: true } },
      variants: {
        where: { isActive: true },
        orderBy: { sortOrder: 'asc' },
        select: { id: true, sku: true, name: true, size: true, thickness: true, color: true, price: true, stock: true, imageUrl: true },
      },
    },
  });
  if (!product) return null;

  return {
    ...product,
    variants: product.variants.map(v => ({ ...v, price: v.price ?? product.price })),
  };
}

export type ProductDetail = NonNullable<Awaited<ReturnType<typeof getProductBySlug>>>;

export async function getRelatedProducts(categoryId: string, excludeId: string, take = 4) {
  'use cache';
  cacheLife('hours');
  cacheTag(CACHE_TAGS.catalog);

  const rows = await db.product.findMany({
    where: { ...publishedWhere, categoryId, id: { not: excludeId } },
    orderBy: [{ isBestSeller: 'desc' }, { createdAt: 'desc' }],
    take,
    select: cardSelect,
  });
  return rows.map(toCard);
}

/** Búsqueda predictiva (no se cachea: depende del texto escrito) */
export async function searchProducts(query: string, take = 6) {
  const q = query.trim();
  if (q.length < 2) return [];
  const rows = await db.product.findMany({
    where: {
      ...publishedWhere,
      OR: [
        { name: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
        { material: { contains: q, mode: 'insensitive' } },
        { category: { name: { contains: q, mode: 'insensitive' } } },
      ],
    },
    orderBy: [{ isBestSeller: 'desc' }, { name: 'asc' }],
    take,
    select: cardSelect,
  });
  return rows.map(toCard);
}

export async function getHeroSlides() {
  'use cache';
  cacheLife('days');
  cacheTag(CACHE_TAGS.hero);

  return db.heroSlide.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: 'asc' },
    select: {
      id: true,
      title: true,
      highlight: true,
      subtitle: true,
      ctaLabel: true,
      ctaHref: true,
      mediaType: true,
      mediaUrl: true,
      posterUrl: true,
    },
  });
}

export type HeroSlideData = Awaited<ReturnType<typeof getHeroSlides>>[number];

/** Joyas del banner principal: archivo de la imagen → producto de la tienda (por URL) */
export const HERO_JEWEL_PRODUCTS: Record<string, string> = {
  'candongas-gruesas': 'candongas-gruesas-doradas',
  'collar-tulipan': 'set-tulipan',
};

/**
 * Joyas del banner enlazadas por SKU: siguen funcionando aunque cambie el nombre o la URL del producto.
 * Vale el SKU exacto de una variante o su prefijo (PUL-MAC-ROJ encuentra PUL-MAC-ROJ-4MM).
 */
export const HERO_JEWEL_SKUS: Record<string, string> = {
  'pulsera-roja': 'PUL-MAC-ROJ',
  'pulsera-negra': 'PUL-8BAL-NEG',
};

/** URL del producto publicado al que pertenece cada SKU (o prefijo de SKU) */
async function slugsBySku(skus: string[]): Promise<Record<string, string>> {
  const variants = await db.productVariant.findMany({
    where: {
      product: publishedWhere,
      OR: skus.flatMap(sku => [{ sku: { equals: sku, mode: 'insensitive' as const } }, { sku: { startsWith: `${sku}-`, mode: 'insensitive' as const } }]),
    },
    select: { sku: true, product: { select: { slug: true } } },
  });
  const out: Record<string, string> = {};
  for (const sku of skus) {
    const match =
      variants.find(v => v.sku.toUpperCase() === sku.toUpperCase()) ??
      variants.find(v => v.sku.toUpperCase().startsWith(`${sku.toUpperCase()}-`));
    if (match) out[sku] = match.product.slug;
  }
  return out;
}

/** Lo necesario para agregar una pieza a la bolsa sin abrir su ficha (variante por defecto) */
export type QuickAddProduct = {
  productId: string;
  slug: string;
  name: string;
  image: string | null;
  price: number;
  variantId: string;
  stock: number;
  href: string;
};

/** Piezas publicadas listas para "agregar a la bolsa", en el orden pedido; omite las que no existen */
async function getQuickAddProducts(slugs: string[]): Promise<Record<string, QuickAddProduct>> {
  const rows = await db.product.findMany({
    where: { ...publishedWhere, slug: { in: slugs } },
    select: {
      id: true,
      slug: true,
      name: true,
      price: true,
      media: { where: { type: 'IMAGE' }, orderBy: { sortOrder: 'asc' }, take: 1, select: { url: true } },
      variants: { where: { isActive: true }, orderBy: { sortOrder: 'asc' }, select: { id: true, price: true, stock: true } },
    },
  });
  const out: Record<string, QuickAddProduct> = {};
  for (const p of rows) {
    const variant = p.variants.find(v => v.stock > 0) ?? p.variants[0];
    if (!variant) continue;
    out[p.slug] = {
      productId: p.id,
      slug: p.slug,
      name: p.name,
      image: p.media[0]?.url ?? null,
      price: variant.price ?? p.price,
      variantId: variant.id,
      stock: variant.stock,
      href: `/producto/${p.slug}`,
    };
  }
  return out;
}

export type HeroJewelInfo = QuickAddProduct;

/** Joyas del banner que están publicadas, por archivo de imagen */
export async function getHeroJewels(): Promise<Record<string, HeroJewelInfo>> {
  'use cache';
  cacheLife('hours');
  cacheTag(CACHE_TAGS.catalog);

  const bySku = await slugsBySku(Object.values(HERO_JEWEL_SKUS));
  const fileToSlug: Record<string, string> = { ...HERO_JEWEL_PRODUCTS };
  for (const [file, sku] of Object.entries(HERO_JEWEL_SKUS)) {
    if (bySku[sku]) fileToSlug[file] = bySku[sku];
  }

  const products = await getQuickAddProducts(Object.values(fileToSlug));
  const out: Record<string, HeroJewelInfo> = {};
  for (const [file, slug] of Object.entries(fileToSlug)) {
    if (products[slug]) out[file] = products[slug];
  }
  return out;
}


export type ShopLook = { image: string; alt: string; products: QuickAddProduct[] };

/** Looks activos del panel, en su orden; si todavía no se ha creado ninguno, los de fábrica */
export async function getShopLooks(): Promise<ShopLook[]> {
  'use cache';
  cacheLife('hours');
  cacheTag(CACHE_TAGS.catalog, CACHE_TAGS.looks);

  const saved = await db.shopLook.findMany({
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    select: {
      imageUrl: true,
      alt: true,
      isActive: true,
      products: { orderBy: { sortOrder: 'asc' }, select: { product: { select: { slug: true } } } },
    },
  });
  const looks = saved.length
    ? saved.filter(l => l.isActive).map(l => ({ image: l.imageUrl, alt: l.alt, products: l.products.map(p => p.product.slug) }))
    : DEFAULT_LOOKS;

  const products = await getQuickAddProducts(looks.flatMap(l => l.products));
  return looks.map(l => ({ image: l.image, alt: l.alt, products: l.products.flatMap(slug => products[slug] ?? []) }));
}

/**
 * Ficha de producto: piezas para "Completa el look". Primero las que se eligieron en el panel para
 * este producto (con stock); si no hay, se eligen solas: de otras categorías, más vendidas primero.
 */
export async function getCompleteTheLook(categoryId: string, excludeId: string, take = 2): Promise<QuickAddProduct[]> {
  'use cache';
  cacheLife('hours');
  cacheTag(CACHE_TAGS.catalog);

  const chosen = await db.product.findUnique({
    where: { id: excludeId },
    select: { complements: { where: { ...publishedWhere, variants: { some: { isActive: true, stock: { gt: 0 } } } }, select: { slug: true } } },
  });
  if (chosen?.complements.length) {
    const slugs = chosen.complements.slice(0, 4).map(c => c.slug);
    const products = await getQuickAddProducts(slugs);
    const picked = slugs.flatMap(s => products[s] ?? []);
    if (picked.length) return picked;
  }

  const rows = await db.product.findMany({
    where: {
      ...publishedWhere,
      categoryId: { not: categoryId },
      id: { not: excludeId },
      variants: { some: { isActive: true, stock: { gt: 0 } } },
    },
    orderBy: [{ isBestSeller: 'desc' }, { createdAt: 'desc' }],
    take: take * 3,
    select: { slug: true, categoryId: true },
  });
  // Una pieza por categoría, para que el look combine tipos distintos (p. ej. aretes + pulsera)
  const seen = new Set<string>();
  const slugs = rows.filter(r => !seen.has(r.categoryId) && seen.add(r.categoryId)).slice(0, take).map(r => r.slug);
  const products = await getQuickAddProducts(slugs);
  return slugs.flatMap(s => products[s] ?? []);
}
