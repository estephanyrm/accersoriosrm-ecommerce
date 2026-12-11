'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { navbarLinks } from '@/constants/links';

export const NavLinks = () => {
  const pathname = usePathname();

  return (
    <nav className="hidden space-x-5 md:flex">
      {navbarLinks.map(link => {
        const isActive = link.href === '/' ? pathname === '/' : pathname.startsWith(link.href);

        return (
          <Link
            key={link.id}
            href={link.href}
            aria-current={isActive ? 'page' : undefined}
            className={`${isActive ? 'text-rm-gold underline' : ''} font-medium transition-all duration-300 hover:text-rm-gold`}
          >
            {link.title}
          </Link>
        );
      })}
    </nav>
  );
};
