import Link from 'next/link';
import { ProductCard } from '@/components/catalog/ProductCard';
import { Reveal } from '@/components/motion/Reveal';
import { getShowcase, type Showcase } from '@/server/catalog';

/** Vitrina configurable desde el panel (marcas de producto: más vendido, novedad, oferta) */
export const ProductShowcase = async ({
  kind,
  eyebrow,
  title,
  href,
  className,
}: {
  kind: Showcase;
  eyebrow: string;
  title: string;
  href: string;
  className?: string;
}) => {
  const products = await getShowcase(kind, 4);
  if (!products.length) return null;

  return (
    <section className={className} aria-labelledby={`vitrina-${kind}`}>
      <div className="container py-16">
        <Reveal className="mb-10 flex items-end justify-between gap-4">
          <div>
            <p className="tagline mb-2 text-xs text-rm-gold">{eyebrow}</p>
            <h2 id={`vitrina-${kind}`} className="text-3xl md:text-4xl">
              {title}
            </h2>
          </div>
          <Link href={href} className="text-sm font-medium whitespace-nowrap underline-offset-4 hover:underline">
            Ver más
          </Link>
        </Reveal>
        <ul className="grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4 lg:gap-x-6">
          {products.map((p, i) => (
            <Reveal as="li" key={p.id} delay={i * 90}>
              <ProductCard product={p} />
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
};
