'use client';

import { User } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { CartTrigger } from '@/components/cart/CartDrawer';
import { WishlistLink } from '@/components/wishlist/WishlistLink';
import { cn } from '@/lib/utils';
import { Logo } from './Logo';
import { MobileMenu } from './MobileMenu';
import { NavLinks } from './NavLinks';
import { SearchDialog } from './SearchDialog';

const iconButton =
  'relative grid size-10 place-items-center rounded-full transition-colors hover:bg-rm-sand hover:text-rm-navy';

export const Navbar = () => {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={cn(
        'sticky top-0 z-40 transition-[background-color,box-shadow,backdrop-filter] duration-500 ease-elegant',
        // En celular y tablet el fondo es casi sólido para que el contenido no se mezcle con los íconos
        scrolled
          ? 'bg-rm-cream/[0.97] shadow-[0_8px_30px_-12px_rgb(20_25_35/0.18)] backdrop-blur-sm lg:bg-rm-cream/75 lg:backdrop-blur-md'
          : 'bg-rm-cream',
      )}
    >
      <div className="container flex h-16 items-center justify-between gap-4 lg:h-20">
        <div className="flex items-center gap-1">
          <MobileMenu />
          <Logo />
        </div>
        <NavLinks />
        <div className="flex items-center gap-1">
          <SearchDialog triggerClassName={iconButton} />
          <Link href="/cuenta" className={iconButton} aria-label="Mi cuenta">
            <User className="size-5" />
          </Link>
          <WishlistLink className={iconButton} />
          <CartTrigger className={iconButton} />
        </div>
      </div>
    </header>
  );
};
