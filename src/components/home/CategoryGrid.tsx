import { ArrowUpRight } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { Reveal } from '@/components/motion/Reveal';
import { getCategories } from '@/server/catalog';

/** Malla de categorías: accesos directos ilustrados por tipo de joya (PRD §3.2) */
export const CategoryGrid = async () => {
  const categories = await getCategories();

  return (
    <section className="container py-20" aria-labelledby="categorias">
      <Reveal className="mb-10 flex items-end justify-between gap-4">
        <div>
          <p className="tagline mb-2 text-xs text-rm-gold">Colecciones</p>
          <h2 id="categorias" className="text-3xl md:text-4xl">
            Encuentra tu pieza
          </h2>
        </div>
        <Link href="/tienda" className="hidden text-sm font-medium underline-offset-4 hover:underline sm:block">
          Ver todo el catálogo
        </Link>
      </Reveal>
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-5 md:gap-4">
        {categories.map((c, i) => (
          <Reveal as="li" key={c.id} delay={i * 90} className={i === 0 ? 'col-span-2 md:col-span-1' : undefined}>
            <Link href={`/${c.slug}`} className="group relative flex aspect-[4/5] overflow-hidden rounded-lg bg-rm-navy">
              {c.image ? (
                <Image
                  src={c.image}
                  alt=""
                  fill
                  sizes="(min-width: 768px) 20vw, 50vw"
                  className="object-cover opacity-90 transition-transform duration-700 ease-elegant group-hover:scale-[1.06]"
                />
              ) : (
                <span className="absolute inset-0 grid place-items-center font-swash text-6xl text-rm-gold/40">RM</span>
              )}
              <span className="absolute inset-0 bg-gradient-to-t from-rm-ink/80 via-rm-ink/10 to-transparent" />
              <span className="relative mt-auto flex w-full items-center justify-between p-4 text-white">
                <span className="font-heading text-xl">{c.name}</span>
                <ArrowUpRight className="size-5 transition-transform duration-500 ease-elegant group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </span>
            </Link>
          </Reveal>
        ))}
      </ul>
    </section>
  );
};
