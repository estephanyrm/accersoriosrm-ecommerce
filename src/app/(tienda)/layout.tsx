import { Suspense } from 'react';
import { MetaPixel } from '@/components/analytics/MetaPixel';
import { AssistantWidget } from '@/components/assistant/AssistantWidget';
import { CartDrawer } from '@/components/cart/CartDrawer';
import { CartHydration } from '@/components/cart/CartHydration';
import { Footer } from '@/components/shared/Footer';
import { Navbar } from '@/components/shared/Navbar';

/** Layout de la tienda pública: encabezado, pie de página y bolsa de compras */
export default function StoreLayout({ children }: LayoutProps<'/'>) {
  return (
    <>
      <div className="flex min-h-screen flex-col">
        <Navbar />
        {children}
        <Footer />
      </div>
      <CartDrawer />
      <CartHydration />
      <AssistantWidget />
      <Suspense fallback={null}>
        <MetaPixel />
      </Suspense>
    </>
  );
}
