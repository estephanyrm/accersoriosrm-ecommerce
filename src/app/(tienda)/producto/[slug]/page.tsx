import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { TrackProductView } from '@/components/analytics/MetaPixel';
import { ProductCard } from '@/components/catalog/ProductCard';
import { Reveal } from '@/components/motion/Reveal';
import { ProductDescription } from '@/components/product/ProductDescription';
import { ProductGallery } from '@/components/product/ProductGallery';
import { ProductInfoTabs } from '@/components/product/ProductInfoTabs';
import { ProductPromises } from '@/components/product/ProductPromises';
import { ProductPurchase } from '@/components/product/ProductPurchase';
import { WishlistButton } from '@/components/wishlist/WishlistButton';
import { absoluteUrl, jsonLd, SITE_NAME } from '@/lib/site';
import { getCompleteTheLook, getProductBySlug, getPublishedProductSlugs, getRelatedProducts } from '@/server/catalog';

export async function generateStaticParams() {
  const products = await getPublishedProductSlugs();
  // Ver [categoria]/page.tsx: marcador 404 mientras no haya productos.
  if (products.length === 0) return [{ slug: '_vacio' }];
  return products.map(p => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<'/producto/[slug]'>): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return {};
  const image = product.media.find(m => m.type === 'IMAGE');
  return {
    title: product.seoTitle ?? product.name,
    description: product.seoDescription ?? product.description.slice(0, 155),
    alternates: { canonical: `/producto/${product.slug}` },
    openGraph: {
      title: product.name,
      description: product.description,
      images: image ? [{ url: absoluteUrl(image.url), alt: image.alt ?? product.name }] : undefined,
    },
  };
}

export default async function ProductPage({ params }: PageProps<'/producto/[slug]'>) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const [related, complements] = await Promise.all([
    getRelatedProducts(product.categoryId, product.id),
    getCompleteTheLook(product.categoryId, product.id),
  ]);
  const images = product.media.filter(m => m.type === 'IMAGE');
  const prices = product.variants.map(v => v.price);
  const inStock = product.variants.some(v => v.stock > 0);

  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description,
    image: images.map(m => absoluteUrl(m.url)),
    sku: product.variants[0]?.sku,
    brand: { '@type': 'Brand', name: SITE_NAME },
    category: product.category.name,
    material: product.material ?? undefined,
    offers: {
      '@type': 'AggregateOffer',
      priceCurrency: 'COP',
      lowPrice: Math.min(...prices),
      highPrice: Math.max(...prices),
      offerCount: product.variants.length,
      availability: inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      url: absoluteUrl(`/producto/${product.slug}`),
    },
  };

  const breadcrumbData = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Inicio', item: absoluteUrl('/') },
      { '@type': 'ListItem', position: 2, name: product.category.name, item: absoluteUrl(`/${product.category.slug}`) },
      { '@type': 'ListItem', position: 3, name: product.name },
    ],
  };

  return (
    <main className="flex-1">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(structuredData)} />
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(breadcrumbData)} />
      <TrackProductView id={product.id} name={product.name} price={prices.length ? Math.min(...prices) : product.price} />

      <div className="container py-8 md:py-12">
        <div className="grid gap-8 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] md:gap-10 lg:gap-16">
          <ProductGallery
            name={product.name}
            slug={product.slug}
            media={product.media.map(m => ({ id: m.id, type: m.type, url: m.url, alt: m.alt }))}
            // Con varias opciones abre con la portada; la foto cambia al elegir una
            initialUrl={product.variants.length === 1 ? product.variants[0].imageUrl : null}
          />

          <div className="flex flex-col gap-7 md:sticky md:top-28 md:self-start">
            <div>
              <nav aria-label="Migas de pan" className="mb-5 text-xs text-muted-foreground">
                <ol className="flex flex-wrap items-center gap-1.5">
                  <li>
                    <Link href="/" className="hover:text-rm-gold">
                      Inicio
                    </Link>
                  </li>
                  <li aria-hidden>›</li>
                  <li>
                    <Link href={`/${product.category.slug}`} className="hover:text-rm-gold">
                      {product.category.name}
                    </Link>
                  </li>
                  <li aria-hidden>›</li>
                  <li aria-current="page" className="text-foreground">
                    {product.name}
                  </li>
                </ol>
              </nav>
              <h1 className="text-3xl leading-tight md:text-[2.5rem]">{product.name}</h1>
            </div>

            <ProductDescription text={product.description} />

            <ProductPurchase
              product={{
                id: product.id,
                slug: product.slug,
                name: product.name,
                compareAtPrice: product.compareAtPrice,
                image: images[0]?.url ?? null,
                variants: product.variants.map(v => ({ id: v.id, name: v.name, price: v.price, stock: v.stock, imageUrl: v.imageUrl })),
              }}
              complements={complements}
              aboveActions={
                <WishlistButton
                  variant="inline"
                  className="self-start"
                  item={{
                    id: product.id,
                    slug: product.slug,
                    name: product.name,
                    price: product.variants.length ? Math.min(...product.variants.map(v => v.price)) : product.price,
                    compareAtPrice: product.compareAtPrice,
                    image: images[0]?.url ?? null,
                    categoryName: product.category.name,
                  }}
                />
              }
            />

            <ProductInfoTabs
              features={product.features}
              material={product.material}
              sizeGuide={product.sizeGuide}
              careInstructions={product.careInstructions}
              deliveryInfo={product.deliveryInfo}
            />

            <ProductPromises />
          </div>
        </div>

        {related.length > 0 && (
          <section className="mt-24" aria-labelledby="relacionados">
            <Reveal>
              <h2 id="relacionados" className="mb-8 font-sans text-lg font-semibold tracking-[0.24em] uppercase md:text-xl">
                También te puede gustar
              </h2>
            </Reveal>
            <ul className="grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-4 md:gap-x-5">
              {related.map((p, i) => (
                <Reveal as="li" key={p.id} delay={i * 80}>
                  <ProductCard product={p} />
                </Reveal>
              ))}
            </ul>
          </section>
        )}
      </div>
    </main>
  );
}
