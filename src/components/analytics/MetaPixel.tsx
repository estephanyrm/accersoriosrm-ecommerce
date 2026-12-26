'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useSyncExternalStore } from 'react';
import { Button } from '@/components/ui/button';
import { PIXEL_ID, readConsent, saveConsent, subscribeConsent, trackPageView, trackViewContent, type Consent } from '@/lib/pixel';

/** `undefined` mientras carga la página: así el aviso no aparece en el HTML del servidor */
const useConsent = () =>
  useSyncExternalStore<Consent | null | undefined>(subscribeConsent, readConsent, () => undefined);

/** Registra las visitas y pide permiso la primera vez. Sin ID de pixel no muestra ni carga nada. */
export const MetaPixel = () => {
  const pathname = usePathname();
  const consent = useConsent();

  useEffect(() => {
    if (consent === 'granted') trackPageView();
  }, [consent, pathname]);

  if (!PIXEL_ID || consent !== null) return null;

  return (
    <section
      aria-label="Permiso para medir la publicidad"
      className="fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-40 rounded-xl border bg-rm-cream p-4 shadow-[0_16px_40px_-12px_rgb(20_25_35/0.45)] sm:right-auto sm:left-4 sm:max-w-sm"
    >
      <p className="text-sm leading-relaxed">
        ¿Nos permites usar cookies de Meta para saber si nuestros anuncios funcionan? No enviamos tu nombre ni tus datos de
        contacto.{' '}
        <Link href="/legal/privacidad" className="underline underline-offset-4 hover:text-rm-gold">
          Más información
        </Link>
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Button variant="outline" className="h-10" onClick={() => saveConsent('denied')}>
          No, gracias
        </Button>
        <Button variant="ink" className="h-10" onClick={() => saveConsent('granted')}>
          Aceptar
        </Button>
      </div>
    </section>
  );
};

/** Avisa que se vio la ficha de un producto */
export const TrackProductView = ({ id, name, price }: { id: string; name: string; price: number }) => {
  const consent = useConsent();
  useEffect(() => {
    if (consent === 'granted') trackViewContent({ id, name, price });
  }, [consent, id, name, price]);
  return null;
};

/** Política de datos: permite cambiar la decisión en cualquier momento */
export const ConsentSettings = () => {
  const consent = useConsent();
  if (!PIXEL_ID || !consent) return null;
  return (
    <p>
      Tu decisión actual: <strong>{consent === 'granted' ? 'aceptaste' : 'no aceptaste'}</strong> la medición de anuncios.{' '}
      <button type="button" className="underline underline-offset-4 hover:text-rm-gold" onClick={() => saveConsent(null)}>
        Cambiar mi decisión
      </button>
    </p>
  );
};
