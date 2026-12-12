'use client';

import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

const HIDDEN = {
  /** Texto y bloques: suben y aparecen */
  rise: 'translate-y-6 opacity-0',
  /** Fotos: se descubren de abajo hacia arriba, como una cortina */
  mask: '[clip-path:inset(100%_0_0_0)]',
} as const;

const SHOWN = {
  rise: 'translate-y-0 opacity-100',
  mask: '[clip-path:inset(0_0_0_0)]',
} as const;

/** Revelación al hacer scroll (PRD §2.3). Sin movimiento cuando el sistema pide movimiento reducido. */
export const Reveal = ({
  children,
  className,
  delay = 0,
  variant = 'rise',
  as: Tag = 'div',
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  variant?: keyof typeof HIDDEN;
  as?: 'div' | 'section' | 'li';
}) => {
  const ref = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '0px 0px -10% 0px', threshold: 0.1 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // La cortina va en una capa interna: un elemento recortado por completo nunca "entra" en pantalla para el observador
  if (variant === 'mask') {
    return (
      <Tag ref={ref as React.Ref<never>} className={className}>
        <div
          style={{ transitionDelay: `${Math.min(delay, 400)}ms` }}
          className={cn(
            'relative size-full transition-[clip-path] duration-1000 ease-elegant motion-reduce:transition-none motion-reduce:[clip-path:none]',
            visible ? SHOWN.mask : HIDDEN.mask,
          )}
        >
          {children}
        </div>
      </Tag>
    );
  }

  return (
    <Tag
      ref={ref as React.Ref<never>}
      style={{ transitionDelay: `${Math.min(delay, 400)}ms` }}
      className={cn(
        'transition-[opacity,transform] duration-700 ease-elegant motion-reduce:transition-none',
        visible ? SHOWN.rise : HIDDEN.rise,
        'motion-reduce:translate-y-0 motion-reduce:opacity-100',
        className,
      )}
    >
      {children}
    </Tag>
  );
};
