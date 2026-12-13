'use client';

import { ArrowRight } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { buttonVariants } from '@/components/ui/button';
import { DEFAULT_HERO_IMAGE } from '@/lib/hero';
import { formatCOP } from '@/lib/format';
import { quickAdd } from '@/lib/quick-add';
import { cn } from '@/lib/utils';
import type { HeroJewelInfo, HeroSlideData } from '@/server/catalog';

function supportsWebGL() {
  try {
    const c = document.createElement('canvas');
    return Boolean(c.getContext('webgl2') ?? c.getContext('webgl'));
  } catch {
    return false;
  }
}

type Props = {
  slide: HeroSlideData | undefined;
  /** Piezas de la escena que están a la venta, por archivo de imagen */
  jewels: Record<string, HeroJewelInfo>;
};

/**
 * Hero con escena 3D animada (Three.js): la moneda RM cae, aparece la modelo y llegan
 * accesorios de la tienda. Al pasar el puntero por una joya se ve su nombre y precio.
 * El texto sale del primer slide activo del panel.
 * Three.js se descarga solo en el navegador; sin WebGL se muestra la imagen del banner.
 */
export const Hero3D = ({ slide, jewels }: Props) => {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'fallback'>('loading');
  const [hover, setHover] = useState<{ file: string; x: number; y: number } | null>(null);
  // La escena se crea una vez; esta referencia le da siempre los datos actuales
  const jewelsRef = useRef(jewels);
  useEffect(() => {
    jewelsRef.current = jewels;
  });

  useEffect(() => {
    const container = canvasRef.current;
    const section = sectionRef.current;
    if (!container || !section) return;
    let cancelled = false;
    let scene: { dispose: () => void } | undefined;
    Promise.resolve()
      .then(() => {
        if (!supportsWebGL()) throw new Error('WebGL no disponible');
        return import('./hero-scene');
      })
      .then(({ createHeroScene }) => {
        if (cancelled) return;
        scene = createHeroScene(container, {
          pointerTarget: section,
          reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
          onReady: () => setState('ready'),
          onJewelHover: setHover,
          onJewelSelect: (file, { x, y }) => {
            const info = jewelsRef.current[file];
            if (info) quickAdd(info, new DOMRect(x - 20, y - 20, 40, 40));
          },
          onError: error => {
            console.error('[hero-3d]', error);
            if (!cancelled) setState('fallback');
          },
        });
      })
      .catch(error => {
        console.error('[hero-3d]', error);
        if (!cancelled) setState('fallback');
      });
    return () => {
      cancelled = true;
      scene?.dispose();
    };
  }, []);

  const hovered = hover ? jewels[hover.file] : undefined;
  const title = slide?.title ?? 'El regalo';
  const highlight = slide?.highlight ?? 'perfecto';
  const cta = slide?.ctaLabel ?? 'Descubre la colección';

  return (
    <section
      ref={sectionRef}
      aria-label="Colección destacada"
      className="relative isolate overflow-hidden bg-[#efe4cf]"
    >
      {/* Fondo: crema detrás del texto que pasa a dorado bronce detrás de la animación.
          En celular la animación va arriba, así que el degradado es vertical. */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,#b8945a_0%,#d9c092_38%,#efe4cf_60%,#efe4cf_100%)] lg:bg-[linear-gradient(90deg,#efe4cf_0%,#efe4cf_35%,#d9c092_65%,#b8945a_100%)]"
      />
      {/* Esquina inferior derecha más oscura y la parte de abajo un poco más oscura (~8 %) */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10 hidden bg-[radial-gradient(60%_70%_at_100%_100%,rgba(160,124,68,0.85)_0%,rgba(160,124,68,0)_100%)] lg:block"
      />
      <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(40,28,10,0)_55%,rgba(40,28,10,0.08)_100%)]" />
      <div className="grid lg:min-h-[clamp(460px,38vw,600px)] lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        {/* Escena 3D */}
        <div className="relative order-1 mx-auto aspect-[1/1.05] w-full max-w-[520px] overflow-hidden sm:aspect-[4/3] sm:max-w-[760px] max-lg:[@media(max-height:500px)]:max-h-[calc(100svh-4rem)] lg:order-2 lg:aspect-auto lg:max-w-none">
          <div
            aria-hidden
            className="absolute inset-0 bg-[radial-gradient(42%_55%_at_45%_45%,rgba(255,235,190,0.45)_0%,rgba(255,235,190,0.2)_55%,rgba(255,235,190,0)_100%)]"
          />
          {state === 'fallback' && (
            <Image src={slide?.mediaUrl || DEFAULT_HERO_IMAGE} alt="" fill priority sizes="(min-width: 768px) 60vw, 100vw" className="object-cover" />
          )}
          <div
            ref={canvasRef}
            aria-hidden
            className={cn(
              'absolute inset-0 transition-opacity duration-1000 ease-out',
              state === 'ready' ? 'opacity-100' : 'opacity-0',
            )}
          />
          {hover && hovered && (
            <div
              aria-hidden
              className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-[calc(100%+14px)] animate-in rounded-full border border-rm-gold/30 bg-white/90 px-3.5 py-1.5 text-xs whitespace-nowrap text-foreground shadow-[0_6px_20px_-8px_rgba(70,50,20,0.35)] backdrop-blur-sm fade-in-0 zoom-in-95 duration-150"
              style={{ left: hover.x, top: hover.y }}
            >
              {hovered.name} <span className="text-rm-gold">· {formatCOP(hovered.price)}</span>
              <span className="ml-2 border-l border-rm-gold/30 pl-2 text-[0.7rem] font-medium tracking-wide text-muted-foreground uppercase">
                Clic para agregar
              </span>
            </div>
          )}
        </div>

        {/* Texto */}
        <div className="relative order-2 flex items-center lg:order-1">
          <div className="w-full px-6 pt-4 pb-24 sm:pt-6 md:px-10 lg:py-16 lg:pr-4 lg:pl-[max(2rem,calc((100vw-90rem)/2+4.5rem))]">
            <p className="animate-fade-up text-[0.7rem] font-medium tracking-[0.42em] text-rm-ink/70 uppercase [animation-delay:40ms] md:text-xs">
              Edición Navidad
            </p>
            <h2 className="mt-4 animate-fade-up font-display text-[clamp(40px,11vw,56px)] leading-[0.88] font-normal tracking-[-0.02em] text-rm-ink [animation-delay:80ms] sm:text-7xl lg:text-[5.6rem] xl:text-[6.4rem]">
              {title}
              {highlight && <span className="block pl-[0.9em] text-[#94692f] italic">{highlight}</span>}
            </h2>
            {slide?.subtitle && (
              <p className="mt-6 max-w-xs animate-fade-up text-base text-rm-ink/75 [animation-delay:180ms] md:text-lg">
                {slide.subtitle}
              </p>
            )}
            <Link
              data-primary-cta
              href={slide?.ctaHref ?? '/tienda'}
              aria-label={cta}
              className={cn(
                buttonVariants({ size: 'xl' }),
                'cta-impulse relative mt-8 min-h-[52px] w-full max-w-[360px] animate-fade-up overflow-hidden shadow-[0_10px_28px_-10px_rgba(148,105,47,0.85)] [animation-delay:280ms] sm:w-auto sm:max-w-none lg:min-h-0',
              )}
            >
              {/* Cada letra da un saltico en ola cada pocos segundos, con un brillo que cruza el botón */}
              <span aria-hidden className="relative">
                {[...cta].map((ch, i) => (
                  <span key={i} className="cta-letter" style={{ '--i': i } as React.CSSProperties}>
                    {ch === ' ' ? '\u00a0' : ch}
                  </span>
                ))}
              </span>
              <ArrowRight aria-hidden className="cta-arrow relative" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};
