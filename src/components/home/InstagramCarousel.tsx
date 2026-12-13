'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import Image from 'next/image';
import { useCallback, useEffect, useRef, useState } from 'react';
import { FaInstagram } from 'react-icons/fa6';
import { cn } from '@/lib/utils';

const AUTOPLAY_MS = 4500;

/**
 * Carrusel de publicaciones: se desliza con el dedo o con las flechas y avanza solo cada pocos
 * segundos. Se detiene al pasar el puntero, al tocarlo, fuera de pantalla o con movimiento reducido.
 */
export const InstagramCarousel = ({ posts, href }: { posts: string[]; href: string }) => {
  const trackRef = useRef<HTMLUListElement>(null);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);
  const paused = useRef(false);

  const updateEdges = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setAtStart(el.scrollLeft < 8);
    setAtEnd(el.scrollLeft + el.clientWidth > el.scrollWidth - 8);
  }, []);

  const step = useCallback((dir: 1 | -1) => {
    const el = trackRef.current;
    const card = el?.querySelector('li');
    if (!el || !card) return;
    const amount = card.getBoundingClientRect().width + 8;
    const atLast = el.scrollLeft + el.clientWidth > el.scrollWidth - 8;
    if (dir === 1 && atLast) el.scrollTo({ left: 0, behavior: 'smooth' });
    else el.scrollBy({ left: dir * amount, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    updateEdges();
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let visible = false;
    const io = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting), { threshold: 0.4 });
    io.observe(el);
    const id = window.setInterval(() => {
      if (visible && !paused.current && document.visibilityState === 'visible') step(1);
    }, AUTOPLAY_MS);
    return () => {
      io.disconnect();
      window.clearInterval(id);
    };
  }, [step, updateEdges]);

  const pause = () => (paused.current = true);
  const resume = () => (paused.current = false);

  return (
    <div className="group/carousel relative" onPointerEnter={pause} onPointerLeave={resume} onFocus={pause} onBlur={resume}>
      <ul
        ref={trackRef}
        onScroll={updateEdges}
        onTouchStart={pause}
        aria-label="Publicaciones de Instagram"
        className="flex snap-x snap-mandatory gap-2 overflow-x-auto scroll-smooth px-4 [scrollbar-width:none] md:px-[max(2rem,calc((100vw-90rem)/2+2rem))] [&::-webkit-scrollbar]:hidden"
      >
        {posts.map(name => (
          <li key={name} className="w-[68vw] shrink-0 snap-start sm:w-[40vw] md:w-[28vw] lg:w-[22vw] xl:w-[19vw]">
            <a
              href={href}
              target="_blank"
              rel="noreferrer"
              aria-label="Ver en Instagram"
              className="group relative block aspect-[4/5] overflow-hidden bg-rm-sand"
            >
              <Image
                src={`/img/instagram/${name}.jpg`}
                alt=""
                fill
                sizes="(min-width: 1280px) 19vw, (min-width: 1024px) 22vw, (min-width: 768px) 28vw, 68vw"
                className="object-cover transition-transform duration-700 ease-elegant group-hover:scale-105"
              />
              <span className="absolute inset-0 grid place-items-center bg-rm-ink/0 text-white opacity-0 transition-all duration-500 group-hover:bg-rm-ink/35 group-hover:opacity-100">
                <FaInstagram className="size-7" />
              </span>
            </a>
          </li>
        ))}
      </ul>
      {(['prev', 'next'] as const).map(dir => (
        <button
          key={dir}
          type="button"
          onClick={() => step(dir === 'next' ? 1 : -1)}
          disabled={dir === 'prev' && atStart}
          aria-label={dir === 'next' ? (atEnd ? 'Volver al inicio' : 'Siguientes publicaciones') : 'Publicaciones anteriores'}
          className={cn(
            'absolute top-1/2 hidden size-11 -translate-y-1/2 place-items-center rounded-full bg-rm-cream/95 text-rm-ink shadow-[0_8px_24px_-10px_rgba(20,25,35,0.5)] transition-all duration-300 hover:bg-white disabled:pointer-events-none disabled:opacity-0 md:grid',
            'opacity-0 group-hover/carousel:opacity-100 focus-visible:opacity-100',
            dir === 'prev' ? 'left-4 lg:left-8' : 'right-4 lg:right-8',
          )}
        >
          {dir === 'next' ? <ChevronRight className="size-5" /> : <ChevronLeft className="size-5" />}
        </button>
      ))}
    </div>
  );
};
