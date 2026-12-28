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

type NavProps = { role: string; /** Pedidos que esperan algo del equipo */ pendingOrders: number };

const List = ({ pathname, role, pendingOrders }: NavProps & { pathname: string }) => (
  <nav aria-label="Panel" className="flex gap-1 overflow-x-auto [scrollbar-color:rgb(255_255_255/0.2)_transparent] [scrollbar-width:thin] lg:flex-col">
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
          {item.href === '/admin/pedidos' && pendingOrders > 0 && (
            <span className="ml-auto rounded-full bg-rm-gold px-2 py-0.5 text-xs font-semibold text-rm-ink" aria-label={`${pendingOrders} por atender`}>
              {pendingOrders}
            </span>
          )}
        </Link>
      );
    })}
  </nav>
);

const Current = (props: NavProps) => <List pathname={usePathname()} {...props} />;

export const AdminNav = (props: NavProps) => (
  <Suspense fallback={<List pathname="" {...props} />}>
    <Current {...props} />
  </Suspense>
);
