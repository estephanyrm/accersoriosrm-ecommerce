'use client';

import { ShoppingBag, Zap } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from '@/lib/toast';
import { QuantityStepper } from '@/components/cart/QuantityStepper';
import { Button } from '@/components/ui/button';
import { discountPercent, formatCOP } from '@/lib/format';
import { flyToCart } from '@/lib/fly-to-cart';
import type { QuickAddProduct } from '@/server/catalog';
import { useCart } from '@/stores/cart';
import { CompleteTheLook } from './CompleteTheLook';
import { StockStatus, VariantPicker, type VariantOption } from './VariantPicker';

export type PurchaseProduct = {
  id: string;
  slug: string;
  name: string;
  compareAtPrice: number | null;
  image: string | null;
  variants: VariantOption[];
};

export const ProductPurchase = ({
  product,
  complements = [],
  aboveActions,
}: {
  product: PurchaseProduct;
  /** Piezas de otras categorías para "Completa el look" */
  complements?: QuickAddProduct[];
  /** Se muestra justo encima de los botones de compra (p. ej. "Me encanta") */
  aboveActions?: React.ReactNode;
}) => {
  const firstAvailable = product.variants.find(v => v.stock > 0) ?? product.variants[0];
  const [selectedId, setSelectedId] = useState(firstAvailable?.id ?? '');
  const [quantity, setQuantity] = useState(1);
  const router = useRouter();
  const addToCart = useCart(s => s.add);
  const openCart = useCart(s => s.open);
  const variant = product.variants.find(v => v.id === selectedId);
  const available = (variant?.stock ?? 0) > 0;

  /** Prepara la pieza para la bolsa; se agrega al llamar el resultado (así el contador cambia cuando la pieza aterriza) */
  const prepare = () => {
    if (!variant || !available) return null;
    return () =>
      addToCart(
        {
          variantId: variant.id,
          productId: product.id,
          slug: product.slug,
          name: product.name,
          variantName: product.variants.length > 1 ? variant.name : null,
          price: variant.price,
          image: product.image,
          maxQuantity: variant.stock,
        },
        quantity,
      );
  };
  const price = variant?.price ?? 0;
  const discount = discountPercent(price, product.compareAtPrice);

  return (
    <div className="flex flex-col gap-6">
      <p className="flex items-baseline gap-3">
        <span className="text-2xl font-semibold">{formatCOP(price)}</span>
        {discount > 0 && product.compareAtPrice && (
          <>
            <span className="text-lg text-muted-foreground line-through">{formatCOP(product.compareAtPrice)}</span>
            <span className="rounded-full bg-rm-gold px-2.5 py-1 text-xs font-semibold text-rm-ink">-{discount}%</span>
          </>
        )}
      </p>

      <VariantPicker
        variants={product.variants}
        selectedId={selectedId}
        onSelect={id => {
          setSelectedId(id);
          setQuantity(1);
        }}
      />

      {variant ? <StockStatus stock={variant.stock} /> : <StockStatus stock={0} />}

      {aboveActions}

      <div className="flex flex-col gap-3 sm:flex-row md:flex-col lg:flex-row">
        {available && (
          <QuantityStepper value={quantity} max={variant?.stock ?? 1} onChange={setQuantity} />
        )}
        <Button
          data-primary-cta
          size="xl"
          className="flex-1"
          disabled={!available}
          onClick={e => {
            const commit = prepare();
            if (!commit) return;
            toast.success('Agregado a tu bolsa', { description: product.name });
            void flyToCart(e.currentTarget, product.image).then(() => {
              commit();
              openCart();
            });
          }}
        >
          <ShoppingBag /> {available ? 'Añadir a la bolsa' : 'Agotado'}
        </Button>
      </div>
      {available && (
        <Button
          data-primary-cta
          size="xl"
          variant="ink"
          onClick={() => {
            const commit = prepare();
            if (!commit) return;
            commit();
            router.push('/checkout');
          }}
        >
          <Zap /> Comprar ahora
        </Button>
      )}

      {complements.length > 0 && (
        <CompleteTheLook
          products={complements}
          main={available && variant ? { name: product.name, price: variant.price * quantity, commit: prepare } : null}
        />
      )}
    </div>
  );
};
