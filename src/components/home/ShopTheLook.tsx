import { Reveal } from '@/components/motion/Reveal';
import { ScrollRail } from './ScrollRail';
import { getShopLooks } from '@/server/catalog';
import { LookCard } from './LookCard';

/** "Compra el look": tres fotos grandes de la modelo; la bolsa de cada foto lista las piezas que lleva */
export const ShopTheLook = async () => {
  const looks = (await getShopLooks()).filter(l => l.products.length > 0);
  if (!looks.length) return null;

  return (
    <section aria-labelledby="compra-el-look">
      <div className="container py-14 md:py-20">
        <Reveal className="mb-8 md:mb-10">
          <h2 id="compra-el-look" className="font-sans text-xl font-semibold tracking-[0.28em] uppercase md:text-2xl">
            Compra el look
          </h2>
        </Reveal>
        <ScrollRail label="Looks" className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 md:scroll-px-0 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-3 md:gap-6 md:overflow-visible md:px-0">
          {looks.map((look, i) => (
            <Reveal as="li" variant="mask" key={look.image} delay={i * 110} className="w-[82vw] shrink-0 snap-start sm:w-[60vw] md:w-auto">
              <LookCard look={look} />
            </Reveal>
          ))}
        </ScrollRail>
      </div>
    </section>
  );
};
