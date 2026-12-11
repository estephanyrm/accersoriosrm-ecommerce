import type { Metadata } from 'next';
import { Alex_Brush, Inter, Playfair_Display } from 'next/font/google';
import { CartDrawer } from '@/components/cart/CartDrawer';
import { CartHydration } from '@/components/cart/CartHydration';
import { Footer } from '@/components/shared/Footer';
import { Navbar } from '@/components/shared/Navbar';
import { Toaster } from '@/components/ui/sonner';
import { SITE_NAME, SITE_URL } from '@/lib/site';
import './globals.css';

const inter = Inter({ subsets: ['latin'], display: 'swap', variable: '--font-inter' });
const playfair = Playfair_Display({ subsets: ['latin'], display: 'swap', variable: '--font-playfair' });
const alexBrush = Alex_Brush({
  weight: '400',
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-alex-brush',
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  title: {
    default: 'Accesorios RM | Bisutería, pulseras, anillos y collares',
    template: '%s | Accesorios RM',
  },
  description:
    'Accesorios para toda ocasión: pulseras, anillos, aretes, collares y earcuffs. Domicilios en Pereira.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es" className={`${inter.variable} ${playfair.variable} ${alexBrush.variable}`}>
      <body>
        <div className="flex min-h-screen flex-col">
          <Navbar />
          {children}
          <Footer />
        </div>
        <CartDrawer />
        <CartHydration />
        <Toaster />
      </body>
    </html>
  );
}
