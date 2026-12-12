'use client';

import { ShoppingBag, Trash2 } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { formatCOP } from '@/lib/format';
import { cn } from '@/lib/utils';
import { cartCount, cartSubtotal, useCart } from '@/stores/cart';
import { QuantityStepper } from './QuantityStepper';

export const CartTrigger = ({ className }: { className?: string }) => {
  const items = useCart(s => s.items);
  const open = useCart(s => s.open);
  const count = cartCount(items);

  return (
    <button type="button" onClick={open} className={className} data-cart-target aria-label={`Abrir carrito (${count} productos)`}>
      <ShoppingBag className="size-5" />
      {count > 0 && (
        <span
          key={count}
          className="absolute -top-0.5 -right-0.5 grid min-w-5 animate-in place-items-center rounded-full bg-rm-gold px-1 text-[0.65rem] leading-5 font-bold text-rm-ink duration-300 zoom-in-50"
        >
          {count}
        </span>
      )}
    </button>
  );
};

export const CartDrawer = () => {
  const { items, isOpen, setOpen, setQuantity, remove, close } = useCart();
  const subtotal = cartSubtotal(items);

  return (
    <Sheet open={isOpen} onOpenChange={setOpen} modal={false}>
      <SheetContent
        side="right"
        overlay={false}
        className="w-full gap-0 border-l bg-rm-cream shadow-[-20px_0_60px_-20px_rgb(20_25_35/0.35)] duration-500 ease-elegant data-[side=right]:data-starting-style:translate-x-full data-[side=right]:data-ending-style:translate-x-full sm:max-w-md"
      >
        <SheetHeader className="border-b px-6 py-5">
          <SheetTitle className="font-heading text-2xl font-normal">Tu bolsa</SheetTitle>
          <SheetDescription>
            {items.length ? `${cartCount(items)} ${cartCount(items) === 1 ? 'pieza' : 'piezas'}` : 'Aún no has agregado piezas.'}
          </SheetDescription>
        </SheetHeader>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
            <ShoppingBag className="size-10 text-rm-gold" strokeWidth={1.2} />
            <p className="font-heading text-xl">Tu bolsa está vacía</p>
            <Link href="/tienda" onClick={close} className={buttonVariants({ size: 'xl' })}>
              Explorar la tienda
            </Link>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y overflow-y-auto px-6">
              {items.map(item => (
                <li key={item.variantId} className="flex gap-4 py-5">
                  <Link
                    href={`/producto/${item.slug}`}
                    onClick={close}
                    className="relative size-24 shrink-0 overflow-hidden rounded-md bg-rm-sand"
                  >
                    {item.image && <Image src={item.image} alt={item.name} fill sizes="96px" className="object-cover" />}
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <div className="flex items-start justify-between gap-2">
                      <Link href={`/producto/${item.slug}`} onClick={close} className="font-heading leading-snug hover:text-rm-gold">
                        {item.name}
                      </Link>
                      <button
                        type="button"
                        onClick={() => remove(item.variantId)}
                        className="rounded-full p-1.5 text-muted-foreground transition-colors hover:bg-rm-sand hover:text-destructive"
                        aria-label={`Eliminar ${item.name}`}
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                    {item.variantName && <p className="text-xs text-muted-foreground">{item.variantName}</p>}
                    <div className="mt-auto flex items-center justify-between pt-2">
                      <QuantityStepper
                        size="sm"
                        value={item.quantity}
                        max={item.maxQuantity}
                        onChange={q => setQuantity(item.variantId, q)}
                      />
                      <span className="font-semibold tabular-nums">{formatCOP(item.price * item.quantity)}</span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <SheetFooter className="gap-3 border-t bg-rm-sand/40 px-6 py-5">
              <div className="flex items-center justify-between text-base">
                <span>Subtotal</span>
                <span className="font-semibold tabular-nums">{formatCOP(subtotal)}</span>
              </div>
              <p className="text-xs text-muted-foreground">El envío y los descuentos se calculan en el checkout.</p>
              <Link href="/checkout" onClick={close} className={cn(buttonVariants({ size: 'xl' }), 'w-full')}>
                Finalizar compra
              </Link>
              <button type="button" onClick={close} className="text-sm underline-offset-4 hover:underline">
                Seguir comprando
              </button>
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
};
