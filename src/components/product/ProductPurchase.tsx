'use client';

import { ShoppingBag, Zap } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import { toast } from '@/lib/toast';
import { QuantityStepper } from '@/components/cart/QuantityStepper';
import { Button } from '@/components/ui/button';
import { discountPercent, formatCOP } from '@/lib/format';
import { flyToCart } from '@/lib/fly-to-cart';
import type { QuickAddProduct } from '@/server/catalog';
import { useCart } from '@/stores/cart';
import { CompleteTheLook } from './CompleteTheLook';
import { StockStatus, VariantPicker, type VariantOption, VARIANT_IMAGE_EVENT, type VariantImageDetail } from './VariantPicker';

export type PurchaseProduct = {
  id: string;
  slug: string;
  name: string;
  compareAtPrice: number | null;
  image: string | null;
  variants: VariantOption[];
};

export const ProductPurchase = ({
  product,
  complements = [],
  aboveActions,
}: {
  product: PurchaseProduct;
  /** Piezas de otras categorías para "Completa el look" */
  complements?: QuickAddProduct[];
  /** Se muestra justo encima de los botones de compra (p. ej. "Me encanta") */
  aboveActions?: React.ReactNode;
}) => {
  // Con varias opciones (letras, tallas) la clienta debe elegir: así nadie compra una por error
  const [selectedId, setSelectedId] = useState(product.variants.length === 1 ? product.variants[0].id : '');
  const [quantity, setQuantity] = useState(1);
  const router = useRouter();
  const addToCart = useCart(s => s.add);
  const openCart = useCart(s => s.open);
  const variant = product.variants.find(v => v.id === selectedId);
  const actionsRef = useRef<HTMLDivElement>(null);
  const pastActions = usePastElement(actionsRef);
  const available = (variant?.stock ?? 0) > 0;
  const pickerRef = useRef<HTMLDivElement>(null);
  /** Falta elegir y todavía queda alguna opción con stock */
  const mustChoose = !variant && product.variants.some(v => v.stock > 0);
  const image = variant?.imageUrl ?? product.image;

  const askToChoose = () => {
    toast.warning('Primero elige una opción');
    pickerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    pickerRef.current?.querySelector<HTMLButtonElement>('[role=radio]')?.focus({ preventScroll: true });
  };

  /** Prepara la pieza para la bolsa; se agrega al llamar el resultado (así el contador cambia cuando la pieza aterriza) */
  const prepare = () => {
    if (!variant || !available) return null;
    return () =>
      addToCart(
        {
          variantId: variant.id,
          productId: product.id,
          slug: product.slug,
          name: product.name,
          variantName: product.variants.length > 1 ? variant.name : null,
          price: variant.price,
          image: variant.imageUrl ?? product.image,
          maxQuantity: variant.stock,
        },
        quantity,
      );
  };
  const prices = product.variants.map(v => v.price);
  const price = variant?.price ?? (prices.length ? Math.min(...prices) : 0);
  const priceVaries = !variant && prices.some(p => p !== price);
  const discount = discountPercent(price, product.compareAtPrice);

  return (
    <div className="flex flex-col gap-6">
      <p className="flex items-baseline gap-3">
        <span className="text-2xl font-semibold">
          {priceVaries && <span className="text-base font-normal">Desde </span>}
          {formatCOP(price)}
        </span>
        {discount > 0 && product.compareAtPrice && (
          <>
            <span className="text-lg text-muted-foreground line-through">{formatCOP(product.compareAtPrice)}</span>
            <span className="rounded-full bg-rm-gold px-2.5 py-1 text-xs font-semibold text-rm-ink">-{discount}%</span>
          </>
        )}
      </p>

      <div ref={pickerRef} className="empty:hidden">
        <VariantPicker
          variants={product.variants}
          selectedId={selectedId}
          onSelect={id => {
            setSelectedId(id);
            setQuantity(1);
            const url = product.variants.find(v => v.id === id)?.imageUrl;
            if (url)
              window.dispatchEvent(new CustomEvent<VariantImageDetail>(VARIANT_IMAGE_EVENT, { detail: { slug: product.slug, url } }));
          }}
        />
      </div>

      {!mustChoose && <StockStatus stock={variant?.stock ?? 0} />}

      {aboveActions}

      {/* Celular: cantidad y "Añadir" en una fila; tablet (columna angosta): uno debajo del otro */}
      <div ref={actionsRef} className="flex flex-row items-stretch gap-3 md:flex-col md:items-start lg:flex-row lg:items-stretch">
        {available && (
          <QuantityStepper value={quantity} max={variant?.stock ?? 1} onChange={setQuantity} />
        )}
        <Button
          data-primary-cta
          size="xl"
          className="min-w-0 flex-1 max-[379px]:px-3 md:w-full md:flex-none lg:w-auto lg:flex-1"
          disabled={!available && !mustChoose}
          onClick={e => {
            if (mustChoose) return askToChoose();
            const commit = prepare();
            if (!commit) return;
            toast.success('Agregado a tu bolsa', { description: product.name });
            void flyToCart(e.currentTarget, image).then(() => {
              commit();
              openCart();
            });
          }}
        >
          <ShoppingBag />
          {mustChoose ? (
            'Elige una opción'
          ) : available ? (
            <>
              <span className="max-[379px]:hidden">Añadir a la bolsa</span>
              <span className="min-[380px]:hidden">Añadir</span>
            </>
          ) : (
            'Agotado'
          )}
        </Button>
      </div>
      {available && (
        <Button
          data-primary-cta
          size="xl"
          variant="ink"
          className="w-full"
          onClick={() => {
            const commit = prepare();
            if (!commit) return;
            commit();
            router.push('/checkout');
          }}
        >
          <Zap /> Comprar ahora
        </Button>
      )}

      {available && variant && (
        <StickyBuyBar
          show={pastActions}
          name={product.name}
          image={image}
          price={variant.price * quantity}
          onAdd={e => {
            const commit = prepare();
            if (!commit) return;
            toast.success('Agregado a tu bolsa', { description: product.name });
            void flyToCart(e.currentTarget, image).then(() => {
              commit();
              openCart();
            });
          }}
        />
      )}

      {complements.length > 0 && (
        <CompleteTheLook
          products={complements}
          main={available && variant ? { name: product.name, price: variant.price * quantity, commit: prepare } : null}
        />
      )}
    </div>
  );
};

/** true cuando el elemento ya quedó por encima de la pantalla (se hizo scroll más abajo) y el pie de página no se ve */
function usePastElement(ref: React.RefObject<HTMLElement | null>) {
  const [past, setPast] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let above = false;
    let footerVisible = false;
    const sync = () => setPast(above && !footerVisible);
    const io = new IntersectionObserver(([e]) => {
      above = !e.isIntersecting && e.boundingClientRect.top < 0;
      sync();
    });
    io.observe(el);
    const footer = document.querySelector('footer');
    const fo = new IntersectionObserver(([e]) => {
      footerVisible = e.isIntersecting;
      sync();
    });
    if (footer) fo.observe(footer);
    return () => {
      io.disconnect();
      fo.disconnect();
    };
  }, [ref]);
  return past;
}

/** Celular y tablet: barra fija abajo con precio y "Añadir" cuando los botones de compra ya no se ven */
const StickyBuyBar = ({
  show,
  name,
  image,
  price,
  onAdd,
}: {
  show: boolean;
  name: string;
  image: string | null;
  price: number;
  onAdd: (e: React.MouseEvent<HTMLButtonElement>) => void;
}) => (
  <div
    aria-hidden={!show}
    inert={!show}
    className={cn(
      'fixed inset-x-0 bottom-0 z-30 border-t border-rm-ink/10 bg-rm-cream/[0.97] px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-[0_-10px_30px_-14px_rgb(20_25_35/0.35)] backdrop-blur-sm transition-transform duration-300 ease-elegant motion-reduce:transition-none lg:hidden',
      show ? 'translate-y-0' : 'translate-y-full',
    )}
  >
    <div className="mx-auto flex max-w-xl items-center gap-3">
      <div className="relative size-11 shrink-0 overflow-hidden rounded-md bg-rm-sand">
        {image && <Image src={image} alt="" fill sizes="44px" className="object-cover" />}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm">{name}</p>
        <p className="text-sm font-semibold">{formatCOP(price)}</p>
      </div>
      <Button data-primary-cta size="lg" className="h-11 shrink-0 px-4" onClick={onAdd}>
        <ShoppingBag /> Añadir
      </Button>
    </div>
  </div>
);
