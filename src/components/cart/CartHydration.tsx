'use client';

import { useEffect } from 'react';
import { useCart } from '@/stores/cart';

/** Carga el carrito guardado en el navegador después del primer render (evita desajustes de hidratación) */
export const CartHydration = () => {
  useEffect(() => {
    void useCart.persist.rehydrate();
  }, []);
  return null;
};
