import Image from 'next/image';
import Link from 'next/link';
import { Reveal } from '@/components/motion/Reveal';
import { ScrollRail } from './ScrollRail';

const collections = [
  { title: 'Novedades', href: '/tienda?orden=novedades', image: '/img/colecciones/novedades.jpg' },
  { title: 'Más vendidos', href: '/tienda', image: '/img/colecciones/mas-vendidos.jpg' },
  { title: 'Infaltables', href: '/pulseras', image: '/img/colecciones/infaltables.jpg' },
];

/** Tres colecciones a pantalla completa con fotos verticales grandes */
export const CollectionTrio = () => (
  <section aria-label="Colecciones">
    <ScrollRail label="Colecciones" className="flex snap-x snap-mandatory gap-1 overflow-x-auto [scrollbar-width:none] md:grid md:grid-cols-3 md:gap-0 md:overflow-visible">
      {collections.map((c, i) => (
        <Reveal as="li" variant="mask" key={c.title} delay={i * 110} className="w-[78vw] shrink-0 snap-start md:w-auto">
          <Link href={c.href} className="group relative flex aspect-[4/5] overflow-hidden bg-rm-sand">
            <Image
              src={c.image}
              alt=""
              fill
              sizes="(min-width: 768px) 34vw, 100vw"
              className="object-cover transition-transform duration-[1200ms] ease-elegant group-hover:scale-[1.04]"
            />
            <span className="absolute inset-0 bg-gradient-to-t from-rm-ink/60 via-rm-ink/5 to-transparent" />
            <span className="relative mt-auto flex w-full flex-col items-center gap-3 px-4 pb-10 text-center text-white md:pb-8 lg:pb-10">
              <span className="tagline text-xl font-semibold md:text-lg lg:text-2xl">{c.title}</span>
              <span className="border-b border-white/70 pb-0.5 text-xs font-medium tracking-[0.2em] uppercase transition-colors group-hover:border-rm-gold group-hover:text-rm-gold">
                Comprar
              </span>
            </span>
          </Link>
        </Reveal>
      ))}
    </ScrollRail>
  </section>
);
