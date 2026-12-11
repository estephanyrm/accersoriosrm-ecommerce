'use client';

import Image from 'next/image';
import { useState } from 'react';
import { cn } from '@/lib/utils';

type Media = { id: string; type: 'IMAGE' | 'VIDEO'; url: string; alt: string | null };

export const ProductGallery = ({ media, name }: { media: Media[]; name: string }) => {
  const [active, setActive] = useState(0);
  const current = media[active];

  return (
    <div className="flex flex-col-reverse gap-3 md:flex-row">
      {media.length > 1 && (
        <ul className="flex gap-3 overflow-x-auto md:flex-col" aria-label="Galería del producto">
          {media.map((m, i) => (
            <li key={m.id}>
              <button
                type="button"
                onClick={() => setActive(i)}
                aria-label={`Ver ${m.type === 'VIDEO' ? 'video' : 'imagen'} ${i + 1}`}
                aria-current={i === active}
                className={cn(
                  'relative block size-18 shrink-0 overflow-hidden rounded-md border-2 bg-rm-sand transition-colors',
                  i === active ? 'border-rm-gold' : 'border-transparent hover:border-border',
                )}
              >
                {m.type === 'VIDEO' ? (
                  <span className="grid size-full place-items-center text-xs font-semibold">Video</span>
                ) : (
                  <Image src={m.url} alt="" fill sizes="72px" className="object-cover" />
                )}
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="relative aspect-[4/5] flex-1 overflow-hidden rounded-xl bg-rm-sand">
        {current?.type === 'VIDEO' ? (
          <video
            key={current.url}
            src={current.url}
            className="size-full object-cover"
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
            className="animate-in object-cover duration-500 fade-in"
          />
        ) : (
          <span className="absolute inset-0 grid place-items-center font-swash text-5xl text-rm-gold">RM</span>
        )}
      </div>
    </div>
  );
};
