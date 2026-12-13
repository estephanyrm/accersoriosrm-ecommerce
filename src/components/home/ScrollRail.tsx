'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

/**
 * Fila deslizable con flechas para celular y tablet: deja claro que hay más tarjetas a los lados
 * (la imagen no está cortada). Las flechas aparecen solo cuando hay hacia dónde moverse y se ocultan
 * desde `md`, donde las tarjetas ya se ven en grilla.
 */
export const ScrollRail = ({
  className,
  label,
  children,
}: {
  /** Clases de la lista que se desliza (flex + overflow-x en celular) */
  className?: string;
  label: string;
  children: React.ReactNode;
}) => {
  const ref = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setEdges({ start: el.scrollLeft <= 4, end: max <= 4 || el.scrollLeft >= max - 4 });
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    update();
    el.addEventListener('scroll', update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      el.removeEventListener('scroll', update);
      ro.disconnect();
    };
  }, [update]);

  const move = (dir: 1 | -1) => {
    const el = ref.current;
    if (!el) return;
    const item = el.querySelector('li');
    const step = item ? item.getBoundingClientRect().width + 8 : el.clientWidth * 0.8;
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollBy({ left: dir * step, behavior: smooth ? 'smooth' : 'auto' });
  };

  const arrow =
    'absolute top-1/2 z-10 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-rm-cream/90 text-rm-navy shadow-[0_8px_22px_-8px_rgb(20_25_35/0.5)] ring-1 ring-rm-ink/10 backdrop-blur-sm transition-opacity duration-300 active:scale-95 md:hidden';

  return (
    <div className="relative">
      <ul ref={ref} aria-label={label} className={className}>
        {children}
      </ul>
      <button
        type="button"
        aria-label="Ver anteriores"
        onClick={() => move(-1)}
        className={cn(arrow, 'left-3', edges.start && 'pointer-events-none opacity-0')}
      >
        <ChevronLeft className="size-5" />
      </button>
      <button
        type="button"
        aria-label="Ver más"
        onClick={() => move(1)}
        className={cn(arrow, 'right-3', edges.end && 'pointer-events-none opacity-0')}
      >
        <ChevronRight className="size-5" />
      </button>
    </div>
  );
};
