'use client';

import { ZoomIn, ZoomOut } from 'lucide-react';
import Image from 'next/image';
import { useEffect, useRef, useState, ViewTransition } from 'react';
import { productMorphName } from '@/components/catalog/ProductCard';
import { cn } from '@/lib/utils';
import { VARIANT_IMAGE_EVENT, type VariantImageDetail } from './VariantPicker';

type Media = { id: string; type: 'IMAGE' | 'VIDEO'; url: string; alt: string | null };

const ZOOM = 2.2;

export const ProductGallery = ({ media, name, slug, initialUrl }: { media: Media[]; name: string; slug: string; initialUrl?: string | null }) => {
  const [active, setActive] = useState(() => Math.max(0, media.findIndex(m => m.url === initialUrl)));
  const [zoomed, setZoomed] = useState(false);
  const frame = useRef<HTMLDivElement>(null);
  const current = media[active];
  const canZoom = current?.type === 'IMAGE';

  /** El zoom se centra donde está el puntero; se escribe directo en el estilo para no renderizar en cada movimiento */
  const aim = (clientX: number, clientY: number) => {
    const el = frame.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = Math.min(100, Math.max(0, ((clientX - r.left) / r.width) * 100));
    const y = Math.min(100, Math.max(0, ((clientY - r.top) / r.height) * 100));
    el.style.setProperty('--zx', `${x}%`);
    el.style.setProperty('--zy', `${y}%`);
  };

  const select = (i: number) => {
    setActive(i);
    setZoomed(false);
  };

  // Al elegir una variante con foto propia (p. ej. "Negra"), la galería salta a esa foto
  useEffect(() => {
    const onVariant = (e: Event) => {
      const { slug: from, url } = (e as CustomEvent<VariantImageDetail>).detail;
      const i = media.findIndex(m => m.url === url);
      if (from === slug && i >= 0) {
        setActive(i);
        setZoomed(false);
      }
    };
    window.addEventListener(VARIANT_IMAGE_EVENT, onVariant);
    return () => window.removeEventListener(VARIANT_IMAGE_EVENT, onVariant);
  }, [media, slug]);

  return (
    <div className="flex flex-col-reverse gap-3 md:sticky md:top-28 md:flex-row md:items-start md:self-start">
      {media.length > 1 && (
        <ul className="flex gap-3 overflow-x-auto md:flex-col" aria-label="Galería del producto">
          {media.map((m, i) => (
            <li key={m.id}>
              <button
                type="button"
                onClick={() => select(i)}
                aria-label={`Ver ${m.type === 'VIDEO' ? 'video' : 'imagen'} ${i + 1}`}
                aria-current={i === active}
                className={cn(
                  'relative block size-18 shrink-0 overflow-hidden border-2 bg-white transition-[border-color,opacity] duration-200',
                  i === active ? 'border-rm-gold' : 'border-transparent opacity-70 hover:border-border hover:opacity-100',
                )}
              >
                {m.type === 'VIDEO' ? (
                  <span className="grid size-full place-items-center text-xs font-semibold">Video</span>
                ) : (
                  <Image src={m.url} alt="" fill sizes="72px" className="object-contain" />
                )}
              </button>
            </li>
          ))}
        </ul>
      )}

      <ViewTransition name={productMorphName(slug)} share="morph" default="none">
        <div
          ref={frame}
          className={cn(
            'relative aspect-square w-full min-w-0 flex-1 overflow-hidden bg-white [--zx:50%] [--zy:50%]',
            canZoom && (zoomed ? 'cursor-zoom-out touch-none' : 'cursor-zoom-in'),
          )}
          onPointerMove={e => zoomed && aim(e.clientX, e.clientY)}
          onPointerLeave={e => {
            // Con mouse, salir del marco quita el zoom; en pantallas táctiles se quita con otro toque
            if (e.pointerType === 'mouse') setZoomed(false);
          }}
          onClick={e => {
            if (!canZoom) return;
            aim(e.clientX, e.clientY);
            setZoomed(z => !z);
          }}
        >
          {current?.type === 'VIDEO' ? (
            <video
              key={current.url}
              src={current.url}
              className="size-full object-contain"
              autoPlay
              muted
              loop
              playsInline
              preload="metadata"
              aria-label={current.alt ?? name}
            />
          ) : current ? (
            <Image
              key={current.url}
              src={current.url}
              alt={current.alt ?? name}
              fill
              priority
              sizes="(min-width: 1024px) 50vw, 100vw"
              style={{ transform: zoomed ? `scale(${ZOOM})` : undefined }}
              className="animate-in object-contain [transform-origin:var(--zx)_var(--zy)] transition-transform duration-500 ease-elegant fade-in motion-reduce:transition-none"
            />
          ) : (
            <span className="absolute inset-0 grid place-items-center font-swash text-5xl text-rm-gold">RM</span>
          )}

          {canZoom && (
            <button
              type="button"
              onClick={e => {
                e.stopPropagation();
                setZoomed(z => !z);
              }}
              aria-pressed={zoomed}
              aria-label={zoomed ? 'Quitar zoom' : 'Ampliar imagen'}
              className="absolute right-3 bottom-3 grid size-10 place-items-center rounded-full bg-rm-cream/85 text-rm-navy shadow-[0_6px_16px_-8px_rgb(20_25_35/0.45)] backdrop-blur-sm transition-colors hover:bg-rm-cream"
            >
              {zoomed ? <ZoomOut className="size-4.5" /> : <ZoomIn className="size-4.5" />}
            </button>
          )}
        </div>
      </ViewTransition>
    </div>
  );
};
