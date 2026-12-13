'use client';

import { GalleryHorizontal, LayoutDashboard, LayoutGrid, type LucideIcon, Package, PiggyBank, ReceiptText, Shirt, ShoppingBag, ShieldCheck, TicketPercent, Truck, Users, Warehouse } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Suspense } from 'react';
import { cn } from '@/lib/utils';

type Item = { href: string; label: string; icon: LucideIcon; roles?: string[] };

export const ADMIN_NAV: Item[] = [
  { href: '/admin', label: 'Resumen', icon: LayoutDashboard },
  { href: '/admin/pedidos', label: 'Pedidos', icon: ShoppingBag },
  { href: '/admin/clientas', label: 'Clientas', icon: Users },
  { href: '/admin/productos', label: 'Productos', icon: Package },
  { href: '/admin/categorias', label: 'Categorías', icon: LayoutGrid },
  { href: '/admin/portada', label: 'Portada', icon: GalleryHorizontal },
  { href: '/admin/looks', label: 'Looks', icon: Shirt },
  { href: '/admin/inventario', label: 'Inventario', icon: Warehouse },
  { href: '/admin/envios', label: 'Envíos', icon: Truck },
  { href: '/admin/cupones', label: 'Cupones', icon: TicketPercent, roles: ['SUPER_ADMIN'] },
  { href: '/admin/finanzas', label: 'Finanzas', icon: PiggyBank, roles: ['SUPER_ADMIN'] },
  { href: '/admin/egresos', label: 'Egresos', icon: ReceiptText, roles: ['SUPER_ADMIN'] },
  { href: '/admin/equipo', label: 'Equipo', icon: ShieldCheck, roles: ['SUPER_ADMIN'] },
];

const List = ({ pathname, role }: { pathname: string; role: string }) => (
  <nav aria-label="Panel" className="flex gap-1 overflow-x-auto lg:flex-col">
    {ADMIN_NAV.filter(i => !i.roles || i.roles.includes(role)).map(item => {
      const active = item.href === '/admin' ? pathname === '/admin' : pathname.startsWith(item.href);
      return (
        <Link
          key={item.href}
          href={item.href}
          aria-current={active ? 'page' : undefined}
          className={cn(
            'flex shrink-0 items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors',
            active ? 'bg-white/10 text-white' : 'text-white/65 hover:bg-white/5 hover:text-white',
          )}
        >
          <item.icon className={cn('size-4', active && 'text-rm-gold-light')} />
          {item.label}
        </Link>
      );
    })}
  </nav>
);

const Current = ({ role }: { role: string }) => <List pathname={usePathname()} role={role} />;

export const AdminNav = ({ role }: { role: string }) => (
  <Suspense fallback={<List pathname="" role={role} />}>
    <Current role={role} />
  </Suspense>
);
