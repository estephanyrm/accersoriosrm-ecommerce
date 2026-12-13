import type { Metadata } from 'next';
import { Alex_Brush, Instrument_Serif, Inter, Playfair_Display } from 'next/font/google';
import { Toaster } from '@/components/ui/sonner';
import { SITE_NAME, SITE_URL } from '@/lib/site';
import './globals.css';

const inter = Inter({ subsets: ['latin'], display: 'swap', variable: '--font-inter' });
const playfair = Playfair_Display({ subsets: ['latin'], display: 'swap', variable: '--font-playfair' });
/** Serif de display para titulares grandes (banner principal) */
const instrument = Instrument_Serif({
  weight: '400',
  style: ['normal', 'italic'],
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-instrument',
});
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
    <html lang="es" className={`${inter.variable} ${playfair.variable} ${instrument.variable} ${alexBrush.variable}`}>
      <body>
        {children}
        <Toaster />
      </body>
    </html>
  );
}
