'use client';

import { Heart, X } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useSyncExternalStore } from 'react';
import { buttonVariants } from '@/components/ui/button';
import { discountPercent, formatCOP } from '@/lib/format';
import { confirmDialog, toast } from '@/lib/toast';
import { cn } from '@/lib/utils';
import { useWishlist } from '@/stores/wishlist';

/** Verdadero cuando la lista guardada en el navegador ya se cargó (evita mostrar "vacía" por un instante) */
const useHydrated = () =>
  useSyncExternalStore(
    cb => useWishlist.persist.onFinishHydration(cb),
    () => useWishlist.persist.hasHydrated(),
    () => false,
  );

export const WishlistView = () => {
  const items = useWishlist(s => s.items);
  const remove = useWishlist(s => s.remove);
  const clear = useWishlist(s => s.clear);
  const hydrated = useHydrated();

  if (!hydrated) return <div className="min-h-[40vh]" aria-busy />;

  if (!items.length) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center py-16 text-center">
        <span className="grid size-16 place-items-center rounded-full bg-rm-sand text-rm-gold">
          <Heart className="size-7" strokeWidth={1.5} />
        </span>
        <h2 className="mt-6 text-2xl">Aún no tienes piezas guardadas</h2>
        <p className="mt-3 text-muted-foreground">
          Toca el corazón de las joyas que te encanten y aquí las tendrás juntas para decidir con calma o compartir la idea de regalo.
        </p>
        <Link href="/tienda" className={cn(buttonVariants({ size: 'xl' }), 'mt-8')}>
          Explorar la tienda
        </Link>
      </div>
    );
  }

  return (
    <>
      <div className="mb-8 flex items-center justify-between gap-4">
        <p className="text-sm text-muted-foreground">
          {items.length} {items.length === 1 ? 'pieza guardada' : 'piezas guardadas'}
        </p>
        <button
          type="button"
          onClick={async () => {
            if (!(await confirmDialog('Se quitarán todas las piezas de tu lista de deseos.', { confirmText: 'Sí, vaciar' }))) return;
            clear();
            toast.info('Tu lista de deseos quedó vacía');
          }}
          className="text-sm font-medium underline-offset-4 hover:underline"
        >
          Vaciar lista
        </button>
      </div>
      <ul className="grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-3 md:gap-x-5 lg:grid-cols-4">
        {items.map(item => {
          const discount = discountPercent(item.price, item.compareAtPrice);
          return (
            <li key={item.slug} className="group relative flex flex-col">
              <Link href={`/producto/${item.slug}`} className="relative block aspect-[3/4] overflow-hidden bg-rm-sand">
                {item.image ? (
                  <Image
                    src={item.image}
                    alt={item.name}
                    fill
                    sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw"
                    className="object-cover transition-transform duration-700 ease-elegant group-hover:scale-[1.04]"
                  />
                ) : (
                  <span className="absolute inset-0 grid place-items-center font-swash text-3xl text-rm-gold">RM</span>
                )}
              </Link>
              <button
                type="button"
                onClick={() => {
                  remove(item.slug);
                  toast.info('Quitado de tu lista de deseos', { description: item.name, duration: 2200 });
                }}
                aria-label={`Quitar ${item.name} de tu lista de deseos`}
                className="absolute top-2.5 right-2.5 grid size-9 place-items-center rounded-full bg-rm-cream/90 text-rm-ink shadow-[0_6px_16px_-8px_rgba(20,25,35,0.45)] transition-transform hover:scale-110 focus-visible:ring-2 focus-visible:ring-rm-gold focus-visible:outline-none"
              >
                <X className="size-4" />
              </button>
              <div className="mt-4 flex flex-col items-center gap-1 px-1 text-center">
                <p className="text-[0.7rem] tracking-[0.15em] text-muted-foreground uppercase">{item.categoryName}</p>
                <h3 className="text-[0.95rem] leading-snug">
                  <Link href={`/producto/${item.slug}`} className="hover:text-rm-gold">
                    {item.name}
                  </Link>
                </h3>
                <p className="flex items-baseline gap-2 text-sm text-muted-foreground">
                  {formatCOP(item.price)}
                  {discount > 0 && item.compareAtPrice && <span className="line-through">{formatCOP(item.compareAtPrice)}</span>}
                </p>
                <Link href={`/producto/${item.slug}`} className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'mt-3')}>
                  Ver y comprar
                </Link>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
};
