'use client';

import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

/** Copia de la pieza al guardarla; el precio vigente se ve al abrir la ficha */
export type WishlistItem = {
  id: string;
  slug: string;
  name: string;
  price: number;
  compareAtPrice: number | null;
  image: string | null;
  categoryName: string;
  addedAt: number;
};

type WishlistState = {
  items: WishlistItem[];
  has: (slug: string) => boolean;
  /** Agrega o quita la pieza; devuelve `true` si quedó guardada */
  toggle: (item: Omit<WishlistItem, 'addedAt'>) => boolean;
  remove: (slug: string) => void;
  clear: () => void;
};

/** Lista de deseos ("Me encanta") guardada en el navegador, sin necesidad de iniciar sesión */
export const useWishlist = create<WishlistState>()(
  persist(
    (set, get) => ({
      items: [],
      has: slug => get().items.some(i => i.slug === slug),
      toggle: item => {
        const saved = get().has(item.slug);
        set(state => ({
          items: saved
            ? state.items.filter(i => i.slug !== item.slug)
            : [{ ...item, addedAt: Date.now() }, ...state.items],
        }));
        return !saved;
      },
      remove: slug => set(state => ({ items: state.items.filter(i => i.slug !== slug) })),
      clear: () => set({ items: [] }),
    }),
    {
      name: 'rm-wishlist',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: state => ({ items: state.items }),
      skipHydration: true,
    },
  ),
);
