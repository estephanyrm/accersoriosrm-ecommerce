import Image from 'next/image';
import Link from 'next/link';
import { Reveal } from '@/components/motion/Reveal';
import { getCategories } from '@/server/catalog';

/** Categorías de borde a borde: fotos cuadradas grandes con el nombre sobre la imagen (PRD §3.2) */
export const CategoryGrid = async () => {
  const categories = await getCategories();

  return (
    <section aria-labelledby="categorias">
      <h2 id="categorias" className="sr-only">
        Categorías
      </h2>
      <ul className="grid grid-cols-2 md:grid-cols-5">
        {categories.map((c, i) => (
          <Reveal as="li" variant="mask" key={c.id} delay={i * 70} className={i === 0 ? 'col-span-2 md:col-span-1' : undefined}>
            <Link
              href={`/${c.slug}`}
              className={`group relative flex overflow-hidden bg-rm-navy ${i === 0 ? 'aspect-[2/1] md:aspect-square' : 'aspect-square'}`}
            >
              {c.image ? (
                <Image
                  src={c.image}
                  alt=""
                  fill
                  sizes="(min-width: 768px) 20vw, 50vw"
                  className="object-cover transition-transform duration-700 ease-elegant group-hover:scale-[1.05]"
                />
              ) : (
                <span className="absolute inset-0 grid place-items-center font-swash text-6xl text-rm-gold/40">RM</span>
              )}
              <span className="absolute inset-0 bg-gradient-to-t from-rm-ink/55 via-transparent to-transparent" />
              <span className="tagline relative mt-auto w-full pb-5 text-center text-sm font-semibold text-white md:text-base">
                {c.name}
              </span>
            </Link>
          </Reveal>
        ))}
      </ul>
    </section>
  );
};
