'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { buttonVariants } from '@/components/ui/button';
import { DEFAULT_HERO_IMAGE } from '@/lib/hero';
import { formatCOP } from '@/lib/format';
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
  /** Nombre, precio y enlace de las joyas de la escena, por archivo de imagen */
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
  const router = useRouter();
  // La escena se crea una vez; estas referencias le dan siempre los datos actuales
  const jewelsRef = useRef(jewels);
  const routerRef = useRef(router);
  useEffect(() => {
    jewelsRef.current = jewels;
    routerRef.current = router;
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
          onJewelSelect: file => {
            const info = jewelsRef.current[file];
            if (info) routerRef.current.push(info.href);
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
  const title = slide?.title ?? 'Lo que brilla hoy';
  const highlight = slide?.highlight ?? 'se recuerda siempre';

  return (
    <section
      ref={sectionRef}
      aria-label="Colección destacada"
      className="relative overflow-hidden bg-rm-sand"
    >
      <div className="grid lg:min-h-[clamp(460px,38vw,600px)] lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        {/* Escena 3D */}
        <div className="relative order-1 aspect-square overflow-hidden sm:aspect-[4/3] lg:order-2 lg:aspect-auto">
          <div
            aria-hidden
            className="absolute inset-0 bg-[radial-gradient(90%_80%_at_70%_45%,#f1e1bd_0%,#ead6ad_40%,transparent_75%),linear-gradient(100deg,var(--color-rm-sand)_0%,#efe2c8_55%,#e7d3a8_100%)]"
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
            </div>
          )}
          {/* Difuminado hacia el color del texto: a la izquierda en pantalla ancha, abajo en celular y tablet */}
          <div className="pointer-events-none absolute inset-y-0 -left-px hidden w-1/4 bg-gradient-to-r from-rm-sand via-rm-sand/60 to-transparent lg:block" />
          <div className="pointer-events-none absolute inset-x-0 -bottom-px h-1/5 bg-gradient-to-t from-rm-sand to-transparent lg:hidden" />
        </div>

        {/* Texto */}
        <div className="relative order-2 flex items-center lg:order-1">
          <div className="w-full px-6 py-10 md:px-10 lg:py-16 lg:pr-4 lg:pl-[max(2rem,calc((100vw-90rem)/2+4.5rem))]">
            <h2 className="animate-fade-up text-4xl leading-[1.05] [animation-delay:80ms] sm:text-5xl lg:text-6xl">
              {title} {highlight && <span className="block text-rm-gold italic">{highlight}</span>}
            </h2>
            {slide?.subtitle && (
              <p className="mt-5 max-w-sm animate-fade-up text-base text-muted-foreground [animation-delay:180ms] md:text-lg">
                {slide.subtitle}
              </p>
            )}
            <Link
              href={slide?.ctaHref ?? '/tienda'}
              className={cn(buttonVariants({ size: 'xl' }), 'mt-8 animate-fade-up [animation-delay:280ms]')}
            >
              {slide?.ctaLabel ?? 'Descubre la colección'}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};
