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

/**
 * Video en bucle, sin sonido. Solo se descarga cuando está por entrar en pantalla y se pausa al salir
 * (así no pesa en la carga inicial del inicio). Con movimiento reducido no se reproduce: queda la portada.
 */
export const ArchVideo = ({ src, poster, label }: { src: string; poster: string; label: string }) => {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let visible = false;
    const sync = () => {
      if (reduced.matches || !visible) {
        video.pause();
        if (reduced.matches) video.currentTime = 0;
        return;
      }
      if (!video.getAttribute('src')) video.src = src;
      video.muted = true;
      void video.play().catch(() => {});
    };
    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        sync();
      },
      { rootMargin: '300px 0px' },
    );
    io.observe(video);
    reduced.addEventListener('change', sync);
    return () => {
      io.disconnect();
      reduced.removeEventListener('change', sync);
    };
  }, [src]);

  return (
    <video
      ref={ref}
      poster={poster}
      muted
      loop
      playsInline
      preload="none"
      aria-label={label}
      className="absolute inset-0 size-full object-cover"
    />
  );
};
