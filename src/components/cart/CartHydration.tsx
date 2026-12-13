'use client';

import { useEffect } from 'react';
import { useCart } from '@/stores/cart';
import { useWishlist } from '@/stores/wishlist';

/** Carga la bolsa y la lista de deseos guardadas en el navegador después del primer render (evita desajustes de hidratación) */
export const CartHydration = () => {
  useEffect(() => {
    void useCart.persist.rehydrate();
    void useWishlist.persist.rehydrate();
  }, []);
  return null;
};
