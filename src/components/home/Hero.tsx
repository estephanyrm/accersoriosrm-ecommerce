'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { HeroSlideData } from '@/server/catalog';

const INTERVAL = 6500;

/** Hero dinámico: crossfade con velocidad controlada, texto animado y soporte de video en bucle (PRD §2.3) */
export const Hero = ({ slides }: { slides: HeroSlideData[] }) => {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = slides.length;

  const go = useCallback((next: number) => setIndex(((next % count) + count) % count), [count]);

  useEffect(() => {
    if (paused || count < 2) return;
    const timer = setTimeout(() => go(index + 1), INTERVAL);
    return () => clearTimeout(timer);
  }, [index, paused, count, go]);

  if (!count) return null;
  const slide = slides[index];

  return (
    <section
      aria-roledescription="carrusel"
      aria-label="Colecciones destacadas"
      className="relative overflow-hidden bg-rm-sand"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="grid md:min-h-[min(78vh,620px)] md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        {/* Medios: crossfade */}
        <div className="relative order-1 aspect-[4/3] overflow-hidden md:order-2 md:aspect-auto">
          {slides.map((s, i) => (
            <div
              key={s.id}
              aria-hidden={i !== index}
              className={cn(
                'absolute inset-0 transition-opacity duration-[1400ms] ease-elegant',
                i === index ? 'opacity-100' : 'opacity-0',
              )}
            >
              {s.mediaType === 'VIDEO' ? (
                <video
                  src={s.mediaUrl}
                  poster={s.posterUrl ?? undefined}
                  className="size-full object-cover"
                  autoPlay
                  muted
                  loop
                  playsInline
                  preload={i === 0 ? 'auto' : 'none'}
                />
              ) : (
                <Image
                  src={s.mediaUrl}
                  alt=""
                  fill
                  priority={i === 0}
                  sizes="(min-width: 768px) 60vw, 100vw"
                  className={cn(
                    'object-cover transition-transform duration-[7000ms] ease-out',
                    i === index ? 'scale-105' : 'scale-100',
                  )}
                />
              )}
            </div>
          ))}
          <div className="pointer-events-none absolute inset-y-0 -left-px hidden w-2/5 bg-gradient-to-r from-rm-sand via-rm-sand/50 to-transparent md:block" />
        </div>

        {/* Texto */}
        <div className="relative order-2 flex items-center md:order-1">
          <div
            key={slide.id}
            className="w-full px-6 py-10 md:py-16 md:pr-4 md:pl-[max(2rem,calc((100vw-80rem)/2+2rem))]"
          >
            <p className="tagline mb-4 animate-fade-up text-xs text-rm-gold">Accesorios RM</p>
            <h2 className="animate-fade-up text-4xl leading-[1.05] [animation-delay:80ms] sm:text-5xl lg:text-6xl">
              {slide.title}{' '}
              {slide.highlight && <span className="block text-rm-gold italic">{slide.highlight}</span>}
            </h2>
            {slide.subtitle && (
              <p className="mt-5 max-w-sm animate-fade-up text-base text-muted-foreground [animation-delay:180ms] md:text-lg">
                {slide.subtitle}
              </p>
            )}
            {slide.ctaLabel && slide.ctaHref && (
              <Link
                href={slide.ctaHref}
                className={cn(buttonVariants({ size: 'xl' }), 'mt-8 animate-fade-up [animation-delay:280ms]')}
              >
                {slide.ctaLabel}
              </Link>
            )}
          </div>
        </div>
      </div>

      {count > 1 && (
        <div className="absolute top-4 right-4 z-10 flex items-center gap-3 md:top-auto md:right-8 md:bottom-8">
          <div className="flex gap-2" role="tablist" aria-label="Seleccionar diapositiva">
            {slides.map((s, i) => (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={i === index}
                aria-label={`Diapositiva ${i + 1}: ${s.title} ${s.highlight ?? ''}`}
                onClick={() => go(i)}
                className={cn(
                  'h-1.5 rounded-full transition-all duration-500 ease-elegant',
                  i === index ? 'w-8 bg-rm-navy' : 'w-3 bg-rm-navy/30 hover:bg-rm-navy/60',
                )}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => go(index - 1)}
            aria-label="Anterior"
            className="grid size-10 place-items-center rounded-full bg-white/70 backdrop-blur transition-colors hover:bg-white"
          >
            <ChevronLeft className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => go(index + 1)}
            aria-label="Siguiente"
            className="grid size-10 place-items-center rounded-full bg-white/70 backdrop-blur transition-colors hover:bg-white"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
      )}
    </section>
  );
};
