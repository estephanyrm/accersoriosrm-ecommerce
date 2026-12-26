'use client';

import { ShoppingBag } from 'lucide-react';
import Link from 'next/link';
import type { ProductCardData } from '@/lib/catalog';
import { quickAdd } from '@/lib/quick-add';
import { cn } from '@/lib/utils';

// z-10: queda por encima del enlace del nombre, que cubre toda la tarjeta
const base =
  'relative z-10 flex h-11 w-full items-center justify-center gap-2 rounded-md border px-2 text-xs font-semibold tracking-[0.08em] uppercase transition-colors focus-visible:ring-2 focus-visible:ring-rm-gold focus-visible:outline-none';
const active = 'border-rm-ink text-rm-ink hover:bg-rm-ink hover:text-rm-cream';

/**
 * Botón de compra de la tarjeta: agrega directo si la pieza tiene una sola variante;
 * si hay tallas o colores para elegir, lleva a la ficha.
 */
export const CardAddButton = ({ product }: { product: ProductCardData }) => {
  if (!product.inStock) {
    return (
      <button type="button" disabled className={cn(base, 'border-rm-ink/20 text-muted-foreground')}>
        Agotado
      </button>
    );
  }

  const variantId = product.defaultVariantId;
  if (!variantId) {
    return (
      <Link href={`/producto/${product.slug}`} aria-label={`Elegir opción de ${product.name}`} className={cn(base, active)}>
        Elegir opción
      </Link>
    );
  }

  return (
    <button
      type="button"
      aria-label={`Agregar ${product.name} a la bolsa`}
      className={cn(base, active)}
      onClick={e =>
        quickAdd(
          {
            productId: product.id,
            slug: product.slug,
            name: product.name,
            image: product.images[0]?.url ?? null,
            price: product.price,
            variantId,
            stock: product.defaultVariantStock,
            href: `/producto/${product.slug}`,
          },
          e.currentTarget,
        )
      }
    >
      <ShoppingBag className="size-4 shrink-0" aria-hidden />
      Agregar
    </button>
  );
};
