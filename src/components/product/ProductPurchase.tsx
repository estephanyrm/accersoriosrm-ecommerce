'use client';

import { ShoppingBag, Zap } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { QuantityStepper } from '@/components/cart/QuantityStepper';
import { Button } from '@/components/ui/button';
import { discountPercent, formatCOP } from '@/lib/format';
import { useCart } from '@/stores/cart';
import { StockStatus, VariantPicker, type VariantOption } from './VariantPicker';

export type PurchaseProduct = {
  id: string;
  slug: string;
  name: string;
  compareAtPrice: number | null;
  image: string | null;
  variants: VariantOption[];
};

export const ProductPurchase = ({ product }: { product: PurchaseProduct }) => {
  const firstAvailable = product.variants.find(v => v.stock > 0) ?? product.variants[0];
  const [selectedId, setSelectedId] = useState(firstAvailable?.id ?? '');
  const [quantity, setQuantity] = useState(1);
  const router = useRouter();
  const addToCart = useCart(s => s.add);
  const openCart = useCart(s => s.open);
  const variant = product.variants.find(v => v.id === selectedId);
  const available = (variant?.stock ?? 0) > 0;

  const add = () => {
    if (!variant || !available) return false;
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
    return true;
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

      <div className="flex flex-col gap-3 sm:flex-row">
        {available && (
          <QuantityStepper value={quantity} max={variant?.stock ?? 1} onChange={setQuantity} />
        )}
        <Button
          size="xl"
          className="flex-1"
          disabled={!available}
          onClick={() => {
            if (add()) {
              toast.success('Agregado a tu bolsa', { description: product.name });
              openCart();
            }
          }}
        >
          <ShoppingBag /> {available ? 'Añadir a la bolsa' : 'Agotado'}
        </Button>
      </div>
      {available && (
        <Button
          size="xl"
          variant="ink"
          onClick={() => {
            if (add()) router.push('/checkout');
          }}
        >
          <Zap /> Comprar ahora
        </Button>
      )}
    </div>
  );
};
