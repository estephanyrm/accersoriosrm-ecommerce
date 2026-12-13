import type { Metadata } from 'next';
import { CatalogHeader } from '@/components/catalog/CatalogView';
import { WishlistView } from '@/components/wishlist/WishlistView';

export const metadata: Metadata = { title: 'Lista de deseos', robots: { index: false } };

export default function WishlistPage() {
  return (
    <main className="flex-1">
      <CatalogHeader title="Lista de deseos" crumbs={[{ label: 'Inicio', href: '/' }, { label: 'Lista de deseos' }]} />
      <div className="container py-10 md:py-14">
        <WishlistView />
      </div>
    </main>
  );
}
