'use client';

import { useState } from 'react';
import { discountPercent, formatCOP } from '@/lib/format';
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
  const variant = product.variants.find(v => v.id === selectedId);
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

      <VariantPicker variants={product.variants} selectedId={selectedId} onSelect={setSelectedId} />

      {variant ? <StockStatus stock={variant.stock} /> : <StockStatus stock={0} />}
    </div>
  );
};
