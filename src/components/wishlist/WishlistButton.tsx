'use client';

import { Heart } from 'lucide-react';
import { useState } from 'react';
import { toast } from '@/lib/toast';
import { cn } from '@/lib/utils';
import { useWishlist, type WishlistItem } from '@/stores/wishlist';

type Props = {
  item: Omit<WishlistItem, 'addedAt'>;
  /** `overlay`: círculo sobre la foto de la tarjeta. `inline`: botón con texto en la ficha */
  variant?: 'overlay' | 'inline';
  className?: string;
};

/** Corazón "Me encanta": guarda o quita la pieza de la lista de deseos */
export const WishlistButton = ({ item, variant = 'overlay', className }: Props) => {
  const saved = useWishlist(s => s.items.some(i => i.slug === item.slug));
  const toggle = useWishlist(s => s.toggle);
  const [pop, setPop] = useState(0);

  const onClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const nowSaved = toggle(item);
    if (nowSaved) setPop(n => n + 1);
    (nowSaved ? toast.success : toast.info)(nowSaved ? 'Guardado en tu lista de deseos' : 'Quitado de tu lista de deseos', {
      description: item.name,
      duration: 2200,
    });
  };

  const label = saved ? `Quitar ${item.name} de tu lista de deseos` : `Guardar ${item.name} en tu lista de deseos`;
  const heart = (
    <Heart
      key={pop}
      className={cn(
        'size-[1.15rem] transition-[color,fill] duration-300',
        saved ? 'fill-rm-gold text-rm-gold' : 'fill-transparent',
        pop > 0 && saved && 'animate-heart-pop motion-reduce:animate-none',
      )}
      strokeWidth={1.7}
    />
  );

  if (variant === 'inline') {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-pressed={saved}
        aria-label={label}
        className={cn(
          'inline-flex items-center gap-2 text-sm font-medium transition-colors hover:text-rm-gold focus-visible:ring-2 focus-visible:ring-rm-gold focus-visible:outline-none',
          className,
        )}
      >
        {heart}
        {saved ? 'En tu lista de deseos' : 'Me encanta'}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={saved}
      aria-label={label}
      className={cn(
        'relative z-10 grid size-9 place-items-center rounded-full bg-rm-cream/90 text-rm-ink shadow-[0_6px_16px_-8px_rgba(20,25,35,0.45)] backdrop-blur-sm transition-transform duration-300 ease-elegant hover:scale-110 focus-visible:ring-2 focus-visible:ring-rm-gold focus-visible:outline-none active:scale-90',
        className,
      )}
    >
      {heart}
    </button>
  );
};
