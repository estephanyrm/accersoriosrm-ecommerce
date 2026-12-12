import Link from 'next/link';
import { ProductCard } from '@/components/catalog/ProductCard';
import { Reveal } from '@/components/motion/Reveal';
import { cn } from '@/lib/utils';
import { getShowcase, type Showcase } from '@/server/catalog';

/** Vitrina configurable desde el panel (marcas de producto: más vendido, novedad, oferta) */
export const ProductShowcase = async ({
  kind,
  title,
  href,
  className,
}: {
  kind: Showcase;
  title: string;
  href: string;
  className?: string;
}) => {
  const products = await getShowcase(kind, 4);
  if (!products.length) return null;

  return (
    <section className={className} aria-labelledby={`vitrina-${kind}`}>
      <div className="container py-14 md:py-20">
        <Reveal className="mb-8 flex items-end justify-between gap-4 md:mb-10">
          <h2 id={`vitrina-${kind}`} className="text-2xl md:text-[2rem]">
            {title}
          </h2>
          <Link href={href} className="text-sm font-medium whitespace-nowrap underline-offset-4 hover:underline">
            Ver más
          </Link>
        </Reveal>
        <ul className={cn('grid grid-cols-2 gap-x-3 gap-y-10 md:gap-x-5', products.length === 3 ? 'md:grid-cols-3' : 'md:grid-cols-4')}>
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
