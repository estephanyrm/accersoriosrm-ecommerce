'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Suspense } from 'react';
import { navbarLinks } from '@/constants/links';
import { cn } from '@/lib/utils';

export const isLinkActive = (pathname: string, href: string) =>
  href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);

/** La ruta actual solo se conoce en tiempo de ejecución: se resuelve dentro de Suspense para no bloquear el prerender */
export const NavLinks = () => (
  <Suspense fallback={<NavList pathname="" />}>
    <CurrentNavList />
  </Suspense>
);

const CurrentNavList = () => <NavList pathname={usePathname()} />;

const NavList = ({ pathname }: { pathname: string }) => {
  return (
    <nav aria-label="Principal" className="hidden items-center gap-5 lg:flex xl:gap-7">
      {navbarLinks.map(link => {
        const active = isLinkActive(pathname, link.href);
        return (
          <Link
            key={link.id}
            href={link.href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'relative py-1 text-sm font-medium tracking-wide whitespace-nowrap transition-colors hover:text-rm-gold',
              'after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-left after:scale-x-0 after:bg-rm-gold after:transition-transform after:duration-300 after:ease-elegant hover:after:scale-x-100',
              active && 'text-rm-gold after:scale-x-100',
            )}
          >
            {link.title}
          </Link>
        );
      })}
    </nav>
  );
};
