'use client';

import './globals.css';
import { ErrorState } from '@/components/shared/ErrorState';

/** Último recurso: falla el diseño raíz. Next exige su propio <html> y <body>. */
export default function GlobalError(props: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="es">
      <body className="flex min-h-svh flex-col bg-rm-cream text-rm-ink">
        <ErrorState {...props} />
      </body>
    </html>
  );
}
