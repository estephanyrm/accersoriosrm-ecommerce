'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { STORE } from '@/config/store';

/** Mensaje amable cuando algo falla sin esperarlo; permite reintentar sin recargar todo */
export const ErrorState = ({ error, reset, homeHref = '/' }: { error: Error & { digest?: string }; reset: () => void; homeHref?: string }) => {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="container my-24 flex flex-1 flex-col items-center gap-4 text-center">
      <p className="font-swash text-5xl text-rm-gold">Ups</p>
      <h1 className="text-2xl font-semibold">Algo no salió bien</h1>
      <p className="max-w-md text-muted-foreground">
        Tuvimos un problema al cargar esta página. Intenta de nuevo; si sigue pasando, escríbenos por WhatsApp.
      </p>
      <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
        <button type="button" onClick={reset} className="inline-flex h-11 items-center rounded-lg bg-rm-gold px-5 text-sm font-semibold text-rm-ink">
          Intentar de nuevo
        </button>
        <Link href={homeHref} className="inline-flex h-11 items-center rounded-lg border px-5 text-sm">
          Volver al inicio
        </Link>
        <a href={`https://wa.me/${STORE.whatsapp}`} target="_blank" rel="noopener noreferrer" className="text-sm underline">
          WhatsApp
        </a>
      </div>
      {error.digest && <p className="text-xs text-muted-foreground">Código: {error.digest}</p>}
    </main>
  );
};
