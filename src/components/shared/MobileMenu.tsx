'use client';

import { Menu } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Suspense, useState } from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { navbarLinks, socialLinks } from '@/constants/links';
import { cn } from '@/lib/utils';
import { isLinkActive } from './NavLinks';

export const MobileMenu = () => (
  <Suspense fallback={<Menu_ pathname="" />}>
    <CurrentMenu />
  </Suspense>
);

const CurrentMenu = () => <Menu_ pathname={usePathname()} />;

const Menu_ = ({ pathname }: { pathname: string }) => {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        className="grid size-10 place-items-center rounded-full transition-colors hover:bg-rm-sand lg:hidden"
        aria-label="Abrir menú"
      >
        <Menu className="size-5" />
      </SheetTrigger>
      <SheetContent side="left" className="w-[85%] bg-rm-cream">
        <SheetHeader>
          <SheetTitle className="font-swash text-3xl font-normal">
            Accesorios <span className="text-rm-gold">RM</span>
          </SheetTitle>
        </SheetHeader>
        <nav aria-label="Menú móvil" className="flex flex-col px-4">
          {navbarLinks.map(link => (
            <Link
              key={link.id}
              href={link.href}
              onClick={() => setOpen(false)}
              aria-current={isLinkActive(pathname, link.href) ? 'page' : undefined}
              className={cn(
                'border-b py-4 font-heading text-xl transition-colors hover:text-rm-gold',
                isLinkActive(pathname, link.href) && 'text-rm-gold',
              )}
            >
              {link.title}
            </Link>
          ))}
        </nav>
        <div className="mt-auto flex gap-2 p-4">
          {socialLinks.map(link => (
            <a
              key={link.id}
              href={link.href}
              target="_blank"
              rel="noreferrer"
              aria-label={link.title}
              className="grid size-11 place-items-center rounded-full border transition-colors hover:bg-rm-navy hover:text-white"
            >
              {link.icon}
            </a>
          ))}
        </div>
      </SheetContent>
    </Sheet>
  );
};
