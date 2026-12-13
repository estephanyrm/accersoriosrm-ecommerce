import { CategoryGrid } from '@/components/home/CategoryGrid';
import { CollectionTrio } from '@/components/home/CollectionTrio';
import { Hero3D } from '@/components/home/Hero3D';
import { InstagramStrip } from '@/components/home/InstagramStrip';
import { Newsletter } from '@/components/home/Newsletter';
import { ProductShowcase } from '@/components/home/ProductShowcase';
import { ShopTheLook } from '@/components/home/ShopTheLook';
import { ValueProposition } from '@/components/home/ValueProposition';
import { getHeroJewels, getHeroSlides } from '@/server/catalog';

export default async function HomePage() {
  const [slides, jewels] = await Promise.all([getHeroSlides(), getHeroJewels()]);

  return (
    <main className="flex-1">
      <h1 className="sr-only">Accesorios RM: bisutería, pulseras, anillos, aretes y collares en Pereira</h1>
      <Hero3D slide={slides[0]} jewels={jewels} />
      <CategoryGrid />
      <ProductShowcase kind="bestSellers" title="Los más vendidos" href="/tienda" />
      <ShopTheLook />
      <CollectionTrio />
      <ProductShowcase kind="newArrivals" title="Novedades" href="/tienda?orden=novedades" />
      <ProductShowcase
        kind="onSale"
        title="Ofertas de temporada"
        href="/tienda"
        className="bg-rm-sand/50"
      />
      <ValueProposition />
      <Newsletter />
      <InstagramStrip />
    </main>
  );
}
