'use client';

import { ShoppingBag } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { formatCOP } from '@/lib/format';
import { quickAdd } from '@/lib/quick-add';
import type { ShopLook } from '@/server/catalog';

export const LookCard = ({ look }: { look: ShopLook }) => (
  <div className="group relative aspect-[4/5] overflow-hidden bg-rm-sand">
    <Image
      src={look.image}
      alt={look.alt}
      fill
      sizes="(min-width: 768px) 31vw, 82vw"
      className="object-cover transition-transform duration-[1200ms] ease-elegant group-hover:scale-[1.03]"
    />
    <Popover>
      <PopoverTrigger
        aria-label={`Ver las piezas del look (${look.products.length})`}
        className="absolute right-4 bottom-4 grid size-12 place-items-center rounded-full bg-rm-cream text-rm-ink shadow-[0_8px_20px_-8px_rgba(20,25,35,0.5)] transition-transform duration-300 ease-elegant hover:scale-110 focus-visible:ring-2 focus-visible:ring-rm-gold focus-visible:outline-none active:scale-95 data-popup-open:scale-110"
      >
        <ShoppingBag className="size-5" strokeWidth={1.6} />
      </PopoverTrigger>
      <PopoverContent side="top" align="end" sideOffset={10} className="w-80 gap-0 rounded-xl p-0">
        <p className="border-b px-4 py-3 text-[0.7rem] font-semibold tracking-[0.22em] text-muted-foreground uppercase">
          Completa el look
        </p>
        <ul className="divide-y">
          {look.products.map(p => (
            <li key={p.variantId} className="flex items-center gap-3 px-4 py-3">
              <Link href={p.href} className="relative size-14 shrink-0 overflow-hidden rounded-md bg-rm-sand">
                {p.image && <Image src={p.image} alt="" fill sizes="56px" className="object-cover" />}
              </Link>
              <div className="min-w-0 flex-1">
                <Link href={p.href} className="line-clamp-2 text-sm leading-snug hover:underline">
                  {p.name}
                </Link>
                <p className="mt-0.5 text-sm font-semibold">{formatCOP(p.price)}</p>
              </div>
              <button
                type="button"
                disabled={p.stock <= 0}
                onClick={e => quickAdd(p, e.currentTarget)}
                aria-label={`Agregar ${p.name} a la bolsa`}
                className="grid size-9 shrink-0 place-items-center rounded-full bg-rm-ink text-rm-cream transition-colors hover:bg-rm-gold hover:text-rm-ink disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ShoppingBag className="size-4" strokeWidth={1.8} />
              </button>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  </div>
);
