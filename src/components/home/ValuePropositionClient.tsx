'use client';

import { useEffect, useRef } from 'react';

/**
 * Hace aparecer una sola vez los hijos con `data-reveal` cuando entran en pantalla
 * (les agrega `data-shown`; los estilos y retrasos van en cada elemento).
 */
export const RevealGroup = ({ className, children }: { className?: string; children: React.ReactNode }) => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const items = ref.current?.querySelectorAll<HTMLElement>('[data-reveal]');
    if (!items?.length) return;
    const io = new IntersectionObserver(
      entries => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.setAttribute('data-shown', '');
          io.unobserve(entry.target);
        }
      },
      { threshold: 0.15 },
    );
    items.forEach(el => io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
};

/** Video en bucle, sin sonido. Con movimiento reducido no se reproduce: queda la portada. */
export const ArchVideo = ({ src, poster, label }: { src: string; poster: string; label: string }) => {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      if (reduced.matches) {
        video.pause();
        video.currentTime = 0;
      } else {
        video.muted = true;
        void video.play().catch(() => {});
      }
    };
    sync();
    reduced.addEventListener('change', sync);
    return () => reduced.removeEventListener('change', sync);
  }, []);

  return (
    <video
      ref={ref}
      src={src}
      poster={poster}
      muted
      loop
      playsInline
      preload="auto"
      aria-label={label}
      className="absolute inset-0 size-full object-cover"
    />
  );
};
