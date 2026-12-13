'use client';

import { toast } from '@/lib/toast';
import { flyToCart } from '@/lib/fly-to-cart';
import type { QuickAddProduct } from '@/server/catalog';
import { useCart } from '@/stores/cart';

/**
 * Agrega una pieza a la bolsa desde fuera de su ficha (banner, "Compra el look"):
 * la miniatura vuela a la bolsa, aparece el aviso y se abre la bolsa al aterrizar.
 */
export const quickAdd = (product: QuickAddProduct, from: HTMLElement | DOMRect) => {
  if (product.stock <= 0) {
    toast.error('Esta pieza está agotada', { description: product.name });
    return;
  }
  const { add, open } = useCart.getState();
  toast.success('Agregado a tu bolsa', { description: product.name });
  void flyToCart(from, product.image).then(() => {
    add({
      variantId: product.variantId,
      productId: product.productId,
      slug: product.slug,
      name: product.name,
      variantName: null,
      price: product.price,
      image: product.image,
      maxQuantity: product.stock,
    });
    open();
  });
};
