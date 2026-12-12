import { ViewTransition } from 'react';

/**
 * La plantilla se vuelve a montar en cada navegación: la página que sale se desvanece rápido y la nueva
 * llega suave. El encabezado y el pie (en el layout) se quedan quietos. Estilos en globals.css.
 */
export default function StoreTemplate({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter="page-enter" exit="page-exit" default="none">
      <div className="flex flex-1 flex-col">{children}</div>
    </ViewTransition>
  );
}
