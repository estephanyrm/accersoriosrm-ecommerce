import type { ProductCardData } from '@/lib/catalog';
import { Reveal } from '../motion/Reveal';
import { ProductCard } from './ProductCard';

export const ProductGrid = ({ products }: { products: ProductCardData[] }) => (
  <ul className="grid grid-cols-2 gap-x-3 gap-y-10 sm:grid-cols-3 md:gap-x-5 xl:grid-cols-4" >
    {products.map((product, i) => (
      <Reveal as="li" key={product.id} delay={(i % 4) * 80}>
        <ProductCard morph product={product} priority={i < 4} />
      </Reveal>
    ))}
  </ul>
);

export const ProductGridSkeleton = ({ count = 8 }: { count?: number }) => (
  <ul className="grid grid-cols-2 gap-x-3 gap-y-10 sm:grid-cols-3 md:gap-x-5 xl:grid-cols-4"  aria-hidden>
    {Array.from({ length: count }, (_, i) => (
      <li key={i} className="flex flex-col gap-3">
        <div className="aspect-[4/5] animate-pulse rounded-lg bg-rm-sand" />
        <div className="h-3 w-1/3 animate-pulse rounded bg-rm-sand" />
        <div className="h-4 w-3/4 animate-pulse rounded bg-rm-sand" />
      </li>
    ))}
  </ul>
);
