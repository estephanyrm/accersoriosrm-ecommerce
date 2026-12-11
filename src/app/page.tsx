import { CategoryGrid } from '@/components/home/CategoryGrid';
import { Hero } from '@/components/home/Hero';
import { InstagramStrip } from '@/components/home/InstagramStrip';
import { Newsletter } from '@/components/home/Newsletter';
import { ProductShowcase } from '@/components/home/ProductShowcase';
import { ValueProposition } from '@/components/home/ValueProposition';
import { getHeroSlides } from '@/server/catalog';

export default async function HomePage() {
  const slides = await getHeroSlides();

  return (
    <main className="flex-1">
      <h1 className="sr-only">Accesorios RM: bisutería, pulseras, anillos, aretes y collares en Pereira</h1>
      <Hero slides={slides} />
      <CategoryGrid />
      <ProductShowcase kind="bestSellers" eyebrow="Favoritos" title="Los más vendidos" href="/tienda" />
      <ValueProposition />
      <ProductShowcase kind="newArrivals" eyebrow="Recién llegados" title="Novedades" href="/tienda?orden=novedades" />
      <ProductShowcase
        kind="onSale"
        eyebrow="Por tiempo limitado"
        title="Ofertas de temporada"
        href="/tienda"
        className="bg-rm-sand/50"
      />
      <Newsletter />
      <InstagramStrip />
    </main>
  );
}
