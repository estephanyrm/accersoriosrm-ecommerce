'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

/** Descripción recortada a pocas líneas con "Ver más" (solo aparece si el texto es largo) */
export const ProductDescription = ({ text }: { text: string }) => {
  const ref = useRef<HTMLParagraphElement>(null);
  const [open, setOpen] = useState(false);
  const [long, setLong] = useState(false);

  useLayoutEffect(() => {
    const el = ref.current;
    if (el) setLong(el.scrollHeight > el.clientHeight + 2);
  }, [text]);

  return (
    <div>
      <p ref={ref} className={cn('leading-relaxed whitespace-pre-line text-muted-foreground', !open && 'line-clamp-4')}>
        {text}
      </p>
      {(long || open) && (
        <button
          type="button"
          onClick={() => setOpen(o => !o)}
          aria-expanded={open}
          className="mt-2 text-sm font-medium underline underline-offset-4 hover:text-rm-gold"
        >
          {open ? 'Ver menos' : 'Ver más'}
        </button>
      )}
    </div>
  );
};
