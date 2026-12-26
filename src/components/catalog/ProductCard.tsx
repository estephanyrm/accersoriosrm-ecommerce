import Image from 'next/image';
import Link from 'next/link';
import { ViewTransition } from 'react';
import type { ProductCardData } from '@/lib/catalog';
import { WishlistButton } from '@/components/wishlist/WishlistButton';
import { discountPercent, formatCOP } from '@/lib/format';
import { cn } from '@/lib/utils';
import { CardAddButton } from './CardAddButton';

/**
 * `morph`: la foto se transforma en la foto grande de la ficha al navegar. Solo donde la pieza aparece
 * una vez en la página (dos nombres iguales cancelan la transición).
 */
export const ProductCard = ({
  product,
  priority = false,
  morph = false,
}: {
  product: ProductCardData;
  priority?: boolean;
  morph?: boolean;
}) => {
  const [primary, secondary] = product.images;
  const discount = discountPercent(product.price, product.compareAtPrice);

  return (
    <article className="group relative flex h-full flex-col">
      <Link href={`/producto/${product.slug}`} className="relative block aspect-[3/4] overflow-hidden bg-rm-sand">
        <MorphFrame name={morph ? productMorphName(product.slug) : undefined}>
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
        </MorphFrame>

        <div className="absolute top-0 right-0 flex flex-col items-end gap-px">
          {!product.inStock && <Badge className="bg-rm-navy text-white">Agotado</Badge>}
          {product.inStock && discount > 0 && <Badge className="bg-rm-gold text-rm-ink">-{discount}%</Badge>}
          {product.inStock && product.isNewArrival && <Badge className="bg-white/90 text-rm-navy">Nuevo</Badge>}
        </div>
      </Link>
      <WishlistButton
        className="absolute top-2.5 left-2.5"
        item={{
          id: product.id,
          slug: product.slug,
          name: product.name,
          price: product.price,
          compareAtPrice: product.compareAtPrice,
          image: primary?.url ?? null,
          categoryName: product.categoryName,
        }}
      />

      <div className="mt-4 flex flex-col items-center gap-1 px-1 text-center">
        <p className="text-[0.7rem] tracking-[0.15em] text-muted-foreground uppercase">{product.categoryName}</p>
        <h3 className="text-[0.95rem] leading-snug max-lg:line-clamp-2">
          <Link
            href={`/producto/${product.slug}`}
            className="bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_1px] bg-[position:50%_100%] bg-no-repeat pb-0.5 transition-[background-size,color] duration-300 ease-elegant group-hover:bg-[length:100%_1px] after:absolute after:inset-0 hover:text-rm-gold"
          >
            {product.name}
          </Link>
        </h3>
        <p className="flex flex-wrap items-baseline justify-center gap-x-2 text-sm">
          <span className="whitespace-nowrap text-muted-foreground">
            {product.hasPriceRange && <span className="font-normal text-muted-foreground">Desde </span>}
            {formatCOP(product.price)}
          </span>
          {discount > 0 && product.compareAtPrice && (
            <span className="whitespace-nowrap text-muted-foreground line-through">{formatCOP(product.compareAtPrice)}</span>
          )}
        </p>
      </div>
      <div className="mt-auto pt-3">
        <CardAddButton product={product} />
      </div>
    </article>
  );
};

export const productMorphName = (slug: string) => `pieza-${slug}`;

/** Marco con nombre de transición compartida; sin nombre no agrega nada */
const MorphFrame = ({ name, children }: { name?: string; children: React.ReactNode }) =>
  name ? (
    <ViewTransition name={name} share="morph" default="none">
      <div className="absolute inset-0">{children}</div>
    </ViewTransition>
  ) : (
    children
  );

const Badge = ({ className, children }: { className?: string; children: React.ReactNode }) => (
  <span className={cn('px-2 py-1 text-[0.62rem] font-semibold tracking-wider uppercase', className)}>
    {children}
  </span>
);
