'use client';

import { Check, ShoppingBag } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { flyToCart } from '@/lib/fly-to-cart';
import { formatCOP } from '@/lib/format';
import { toast } from '@/lib/toast';
import { cn } from '@/lib/utils';
import type { QuickAddProduct } from '@/server/catalog';
import { useCart } from '@/stores/cart';

type Main = { name: string; price: number; commit: () => (() => void) | null };

/**
 * "Completa el look": piezas de otras categorías que combinan con la que se está viendo.
 * Se marcan o desmarcan y se agregan junto con la pieza principal en un solo clic.
 */
export const CompleteTheLook = ({ products, main }: { products: QuickAddProduct[]; main: Main | null }) => {
  const [checked, setChecked] = useState<Set<string>>(() => new Set(products.map(p => p.variantId)));
  const selected = products.filter(p => checked.has(p.variantId));
  const total = (main?.price ?? 0) + selected.reduce((sum, p) => sum + p.price, 0);

  const toggle = (id: string) =>
    setChecked(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const addTogether = (e: React.MouseEvent<HTMLButtonElement>) => {
    const commitMain = main?.commit() ?? null;
    if (!commitMain && !selected.length) return;
    const { add, open } = useCart.getState();
    const count = selected.length + (commitMain ? 1 : 0);
    toast.success(count > 1 ? `${count} piezas agregadas a tu bolsa` : 'Agregado a tu bolsa', {
      description: [main && commitMain ? main.name : null, ...selected.map(p => p.name)].filter(Boolean).join(' · '),
    });
    void flyToCart(e.currentTarget, selected[0]?.image ?? null).then(() => {
      commitMain?.();
      for (const p of selected) {
        add({
          variantId: p.variantId,
          productId: p.productId,
          slug: p.slug,
          name: p.name,
          variantName: null,
          price: p.price,
          image: p.image,
          maxQuantity: p.stock,
        });
      }
      open();
    });
  };

  return (
    <section aria-labelledby="completa-el-look" className="border-t pt-6">
      <h2 id="completa-el-look" className="font-sans text-xs font-semibold tracking-[0.24em] uppercase">
        Completa el look
      </h2>
      <ul className="mt-4 divide-y rounded-lg border bg-white/60">
        {products.map(p => {
          const on = checked.has(p.variantId);
          return (
            <li key={p.variantId} className="flex items-center gap-3 p-3">
              <button
                type="button"
                role="checkbox"
                aria-checked={on}
                aria-label={`Incluir ${p.name}`}
                onClick={() => toggle(p.variantId)}
                className={cn(
                  'grid size-5 shrink-0 place-items-center rounded border transition-colors focus-visible:ring-2 focus-visible:ring-rm-gold focus-visible:outline-none',
                  on ? 'border-rm-ink bg-rm-ink text-rm-cream' : 'border-rm-ink/30 bg-white',
                )}
              >
                {on && <Check className="size-3.5" strokeWidth={3} />}
              </button>
              <Link href={p.href} className="relative size-16 shrink-0 overflow-hidden rounded-md bg-rm-sand">
                {p.image && <Image src={p.image} alt="" fill sizes="64px" className="object-cover" />}
              </Link>
              <div className="min-w-0 flex-1">
                <Link href={p.href} className="line-clamp-2 text-sm leading-snug hover:text-rm-gold">
                  {p.name}
                </Link>
                <p className="mt-0.5 text-sm font-semibold">{formatCOP(p.price)}</p>
              </div>
            </li>
          );
        })}
      </ul>
      <button
        type="button"
        data-primary-cta
        onClick={addTogether}
        disabled={!selected.length && !main}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-md border border-rm-ink px-4 py-3 text-xs font-semibold tracking-[0.14em] uppercase transition-colors hover:bg-rm-ink hover:text-rm-cream disabled:pointer-events-none disabled:opacity-40"
      >
        <ShoppingBag className="size-4" />
        {main ? 'Añadir juntos a la bolsa' : 'Añadir a la bolsa'}
        {total > 0 && <span className="font-normal tracking-normal normal-case">· {formatCOP(total)}</span>}
      </button>
    </section>
  );
};
