'use client';

import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { trackAddToCart } from '@/lib/pixel';

export type CartItem = {
  variantId: string;
  productId: string;
  slug: string;
  name: string;
  variantName: string | null;
  /** Precio mostrado al agregar; el servidor lo vuelve a validar en el checkout */
  price: number;
  image: string | null;
  quantity: number;
  /** Stock disponible al agregar (límite de cantidad en la interfaz) */
  maxQuantity: number;
};

type CartState = {
  items: CartItem[];
  isOpen: boolean;
  add: (item: Omit<CartItem, 'quantity'>, quantity?: number) => void;
  setQuantity: (variantId: string, quantity: number) => void;
  remove: (variantId: string) => void;
  clear: () => void;
  /** Reemplaza precios/stock con los datos validados por el servidor */
  sync: (updates: { variantId: string; price: number; maxQuantity: number }[]) => void;
  open: () => void;
  close: () => void;
  setOpen: (open: boolean) => void;
};

const clamp = (n: number, max: number) => Math.max(1, Math.min(n, Math.max(max, 1)));

export const useCart = create<CartState>()(
  persist(
    set => ({
      items: [],
      isOpen: false,
      add: (item, quantity = 1) => {
        set(state => {
          const existing = state.items.find(i => i.variantId === item.variantId);
          const items = existing
            ? state.items.map(i =>
                i.variantId === item.variantId
                  ? { ...i, ...item, quantity: clamp(i.quantity + quantity, item.maxQuantity) }
                  : i,
              )
            : [...state.items, { ...item, quantity: clamp(quantity, item.maxQuantity) }];
          return { items };
        });
        trackAddToCart({ productId: item.productId, name: item.name, price: item.price, quantity });
      },
      setQuantity: (variantId, quantity) =>
        set(state => ({
          items: state.items.map(i => (i.variantId === variantId ? { ...i, quantity: clamp(quantity, i.maxQuantity) } : i)),
        })),
      remove: variantId => set(state => ({ items: state.items.filter(i => i.variantId !== variantId) })),
      clear: () => set({ items: [] }),
      sync: updates =>
        set(state => ({
          items: state.items
            .map(i => {
              const u = updates.find(x => x.variantId === i.variantId);
              return u ? { ...i, price: u.price, maxQuantity: u.maxQuantity, quantity: Math.min(i.quantity, u.maxQuantity) } : i;
            })
            .filter(i => i.quantity > 0),
        })),
      open: () => set({ isOpen: true }),
      close: () => set({ isOpen: false }),
      setOpen: isOpen => set({ isOpen }),
    }),
    {
      name: 'rm-cart',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: state => ({ items: state.items }),
      skipHydration: true,
    },
  ),
);

export const cartCount = (items: CartItem[]) => items.reduce((sum, i) => sum + i.quantity, 0);
export const cartSubtotal = (items: CartItem[]) => items.reduce((sum, i) => sum + i.price * i.quantity, 0);
