import Image from 'next/image';
import Link from 'next/link';
import type { ProductCardData } from '@/lib/catalog';
import { discountPercent, formatCOP } from '@/lib/format';
import { cn } from '@/lib/utils';

export const ProductCard = ({ product, priority = false }: { product: ProductCardData; priority?: boolean }) => {
  const [primary, secondary] = product.images;
  const discount = discountPercent(product.price, product.compareAtPrice);

  return (
    <article className="group relative flex flex-col">
      <Link
        href={`/producto/${product.slug}`}
        className="relative block aspect-[4/5] overflow-hidden rounded-lg bg-rm-sand shadow-[0_0_0_rgb(20_25_35/0)] transition-shadow duration-500 ease-elegant group-hover:shadow-[0_20px_45px_-20px_rgb(20_25_35/0.35)]"
      >
        {primary ? (
          <Image
            src={primary.url}
            alt={primary.alt}
            fill
            priority={priority}
            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
            className={cn(
              'object-cover transition-[transform,opacity] duration-700 ease-elegant',
              secondary ? 'group-hover:opacity-0' : 'group-hover:scale-[1.04]',
            )}
          />
        ) : (
          <span className="absolute inset-0 grid place-items-center font-swash text-3xl text-rm-gold">RM</span>
        )}
        {secondary && (
          <Image
            src={secondary.url}
            alt={secondary.alt}
            fill
            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
            className="scale-[1.04] object-cover opacity-0 transition-[transform,opacity] duration-700 ease-elegant group-hover:scale-100 group-hover:opacity-100"
          />
        )}

        <div className="absolute top-3 left-3 flex flex-col items-start gap-1.5">
          {!product.inStock && <Badge className="bg-rm-navy text-white">Agotado</Badge>}
          {product.inStock && discount > 0 && <Badge className="bg-rm-gold text-rm-ink">-{discount}%</Badge>}
          {product.inStock && product.isNewArrival && <Badge className="bg-white/90 text-rm-navy">Nuevo</Badge>}
        </div>
      </Link>

      <div className="mt-3 flex flex-col gap-1 px-0.5">
        <p className="text-[0.7rem] tracking-[0.15em] text-muted-foreground uppercase">{product.categoryName}</p>
        <h3 className="font-heading text-base leading-snug">
          <Link href={`/producto/${product.slug}`} className="after:absolute after:inset-0 hover:text-rm-gold">
            {product.name}
          </Link>
        </h3>
        <p className="flex items-baseline gap-2 text-sm">
          <span className="font-semibold">
            {product.hasPriceRange && <span className="font-normal text-muted-foreground">Desde </span>}
            {formatCOP(product.price)}
          </span>
          {discount > 0 && product.compareAtPrice && (
            <span className="text-muted-foreground line-through">{formatCOP(product.compareAtPrice)}</span>
          )}
        </p>
      </div>
    </article>
  );
};

const Badge = ({ className, children }: { className?: string; children: React.ReactNode }) => (
  <span className={cn('rounded-full px-2.5 py-1 text-[0.65rem] font-semibold tracking-wider uppercase', className)}>
    {children}
  </span>
);
