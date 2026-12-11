import type { Metadata } from 'next';
import { Alex_Brush } from 'next/font/google';
import { Footer } from '@/components/shared/Footer';
import { Navbar } from '@/components/shared/Navbar';
import './globals.css';

const alexBrush = Alex_Brush({
  weight: '400',
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-alex-brush',
});

export const metadata: Metadata = {
  title: {
    default: 'Accesorios RM | Bisutería, pulseras, anillos y collares',
    template: '%s | Accesorios RM',
  },
  description:
    'Accesorios para toda ocasión: pulseras, anillos, aretes, collares y earcuffs. Domicilios en Pereira.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es" className={alexBrush.variable}>
      <body className="bg-rm-cream text-rm-charcoal font-serif">
        <div className="flex min-h-screen flex-col">
          <Navbar />
          {children}
          <Footer />
        </div>
      </body>
    </html>
  );
}
