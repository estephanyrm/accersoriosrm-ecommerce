'use client';

import { Heart } from 'lucide-react';
import Link from 'next/link';
import { useWishlist } from '@/stores/wishlist';

/** Corazón del encabezado con el número de piezas guardadas */
export const WishlistLink = ({ className }: { className?: string }) => {
  const count = useWishlist(s => s.items.length);
  return (
    <Link href="/lista-de-deseos" className={className} aria-label={`Lista de deseos (${count} piezas)`}>
      <Heart className="size-5" />
      {count > 0 && (
        <span
          key={count}
          className="absolute -top-0.5 -right-0.5 grid min-w-5 animate-in place-items-center rounded-full bg-rm-gold px-1 text-[0.65rem] leading-5 font-bold text-rm-ink duration-300 zoom-in-50"
        >
          {count}
        </span>
      )}
    </Link>
  );
};
