'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Building2, CreditCard, Loader2, Lock, ShoppingBag, Smartphone, Tag, Truck, X } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState, useSyncExternalStore, useTransition } from 'react';
import { Controller, useForm, useWatch, type FieldPath } from 'react-hook-form';
import { toast } from '@/lib/toast';
import { z } from 'zod';
import { buttonVariants, Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { DEPARTMENT_NAMES, DEPARTMENTS } from '@/lib/colombia';
import { formatCOP } from '@/lib/format';
import { cn } from '@/lib/utils';
import { checkoutSchema, type CheckoutMethod } from '@/lib/validation/checkout';
import { getCheckoutQuote, placeOrder, type CheckoutQuote } from '@/server/actions/checkout';
import { cartSubtotal, useCart } from '@/stores/cart';

const formSchema = checkoutSchema.omit({ items: true, couponCode: true });
type FormInput = z.input<typeof formSchema>;

const METHODS: { value: CheckoutMethod; title: string; description: string; icon: typeof CreditCard; online?: boolean }[] = [
  {
    value: 'WOMPI',
    title: 'Pago en línea',
    description: 'Tarjeta crédito/débito, PSE, Nequi, Bancolombia y más con Wompi',
    icon: CreditCard,
    online: true,
  },
  { value: 'BANK_TRANSFER', title: 'Transferencia bancaria', description: 'Sube el comprobante después de transferir', icon: Building2 },
  { value: 'NEQUI', title: 'Nequi', description: 'Envía a nuestro número y sube el comprobante', icon: Smartphone },
  { value: 'DAVIPLATA', title: 'Daviplata', description: 'Envía a nuestro número y sube el comprobante', icon: Smartphone },
];

const useDebounced = <T,>(value: T, ms: number) => {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return debounced;
};

const FieldError = ({ message, id }: { message?: string; id: string }) =>
  message ? (
    <p id={id} className="mt-1.5 text-sm text-destructive">
      {message}
    </p>
  ) : null;

export const CheckoutForm = ({ onlinePayments }: { onlinePayments: boolean }) => {
  const router = useRouter();
  const items = useCart(s => s.items);
  const ready = useSyncExternalStore(
    onChange => useCart.persist.onFinishHydration(onChange),
    () => useCart.persist.hasHydrated(),
    () => false,
  );
  const clearCart = useCart(s => s.clear);
  const syncCart = useCart(s => s.sync);

  const [couponInput, setCouponInput] = useState('');
  const [couponCode, setCouponCode] = useState<string>();
  const [quoted, setQuoted] = useState<{ params: unknown; quote: CheckoutQuote } | null>(null);
  const [submitting, startSubmit] = useTransition();

  const {
    register,
    control,
    handleSubmit,
    setError,
    setFocus,
    formState: { errors },
  } = useForm<FormInput>({
    resolver: zodResolver(formSchema),
    mode: 'onTouched',
    defaultValues: {
      email: '',
      fullName: '',
      phone: '',
      documentId: '',
      department: '',
      city: '',
      line1: '',
      line2: '',
      notes: '',
      paymentMethod: onlinePayments ? 'WOMPI' : 'BANK_TRANSFER',
      acceptsMarketing: false,
    },
  });

  const [department, city, email] = useWatch({ control, name: ['department', 'city', 'email'] });
  const lines = useMemo(() => items.map(i => ({ variantId: i.variantId, quantity: i.quantity })), [items]);
  const params = useDebounced(
    useMemo(() => ({ items: lines, department, city, couponCode, email }), [lines, department, city, couponCode, email]),
    350,
  );
  const quote = quoted?.quote ?? null;
  const quoting = Boolean(params.items.length) && quoted?.params !== params;

  useEffect(() => {
    if (!params.items.length) return;
    let active = true;
    getCheckoutQuote({
      ...params,
      department: params.department || undefined,
      city: params.city?.trim().length >= 2 ? params.city : undefined,
      email: z.email().safeParse(params.email).success ? params.email : undefined,
    })
      .then(q => {
        if (!active || !q) return;
        setQuoted({ params, quote: q });
        // Ajusta la bolsa con precios y stock reales del servidor
        const updates = q.lines.map(l => ({ variantId: l.variantId, price: l.unitPrice, maxQuantity: l.stock }));
        const removed = q.unavailable.map(variantId => ({ variantId, price: 0, maxQuantity: 0 }));
        const current = useCart.getState().items;
        const changed = [...updates, ...removed].some(u => {
          const item = current.find(i => i.variantId === u.variantId);
          return item && (item.price !== u.price || item.maxQuantity !== u.maxQuantity || item.quantity > u.maxQuantity);
        });
        if (changed) {
          syncCart(updates.concat(removed));
          if (removed.length || q.lines.some(l => l.quantity < l.requested))
            toast.warning('Actualizamos tu bolsa: algunas piezas cambiaron de disponibilidad.');
        }
      });
    return () => {
      active = false;
    };
  }, [params, syncCart]);

  const onSubmit = (data: FormInput) =>
    startSubmit(async () => {
      const result = await placeOrder({ ...data, items: lines, couponCode: quote?.coupon?.ok ? quote.coupon.code : undefined });
      if (!result.ok) {
        if (result.fieldErrors) {
          const entries = Object.entries(result.fieldErrors);
          for (const [field, message] of entries) setError(field as FieldPath<FormInput>, { message });
          if (entries[0]) setFocus(entries[0][0] as FieldPath<FormInput>);
        }
        toast.error(result.error);
        return;
      }
      clearCart();
      if (result.redirectUrl.startsWith('http')) window.location.assign(result.redirectUrl);
      else router.push(result.redirectUrl);
    });

  if (!ready) return <CheckoutSkeleton />;

  if (!items.length && !submitting)
    return (
      <div className="flex flex-col items-center gap-4 py-24 text-center">
        <ShoppingBag className="size-10 text-rm-gold" strokeWidth={1.2} />
        <h2 className="text-2xl">Tu bolsa está vacía</h2>
        <p className="text-muted-foreground">Agrega tus piezas favoritas para continuar con la compra.</p>
        <Link href="/tienda" className={buttonVariants({ size: 'xl' })}>
          Explorar la tienda
        </Link>
      </div>
    );

  const subtotal = quote?.subtotal ?? cartSubtotal(items);
  const citySuggestions = department ? DEPARTMENTS[department] ?? [] : [];
  const field = (name: FieldPath<FormInput>) => ({
    id: name,
    'aria-invalid': Boolean(errors[name as keyof FormInput]),
    'aria-describedby': errors[name as keyof FormInput] ? `${name}-error` : undefined,
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-14">
      <div className="space-y-10">
        <fieldset className="space-y-4">
          <legend className="mb-4 font-heading text-2xl">Contacto</legend>
          <div>
            <Label htmlFor="email">Correo electrónico</Label>
            <Input type="email" autoComplete="email" inputMode="email" className="mt-1.5 h-11 bg-white!" {...field('email')} {...register('email')} />
            <FieldError id="email-error" message={errors.email?.message} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="phone">Celular / WhatsApp</Label>
              <Input type="tel" autoComplete="tel-national" inputMode="tel" placeholder="300 123 4567" className="mt-1.5 h-11 bg-white!" {...field('phone')} {...register('phone')} />
              <FieldError id="phone-error" message={errors.phone?.message} />
            </div>
            <div>
              <Label htmlFor="documentId" className="flex-wrap gap-x-1.5 gap-y-0.5">
                Cédula <span className="font-normal text-muted-foreground">(opcional, para la factura)</span>
              </Label>
              <Input inputMode="numeric" className="mt-1.5 h-11 bg-white!" {...field('documentId')} {...register('documentId')} />
              <FieldError id="documentId-error" message={errors.documentId?.message} />
            </div>
          </div>
        </fieldset>

        <fieldset className="space-y-4">
          <legend className="mb-4 font-heading text-2xl">Envío</legend>
          <div>
            <Label htmlFor="fullName">Nombre completo de quien recibe</Label>
            <Input autoComplete="name" className="mt-1.5 h-11 bg-white!" {...field('fullName')} {...register('fullName')} />
            <FieldError id="fullName-error" message={errors.fullName?.message} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="department">Departamento</Label>
              <select
                autoComplete="address-level1"
                className="mt-1.5 h-11 w-full rounded-lg border border-input bg-white px-2.5 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive md:text-sm"
                {...field('department')}
                {...register('department')}
              >
                <option value="">Selecciona…</option>
                {DEPARTMENT_NAMES.map(d => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
              <FieldError id="department-error" message={errors.department?.message} />
            </div>
            <div>
              <Label htmlFor="city">Ciudad o municipio</Label>
              <Input list="city-options" autoComplete="address-level2" className="mt-1.5 h-11 bg-white!" {...field('city')} {...register('city')} />
              <datalist id="city-options">
                {citySuggestions.map(c => (
                  <option key={c} value={c} />
                ))}
              </datalist>
              <FieldError id="city-error" message={errors.city?.message} />
            </div>
          </div>
          <div>
            <Label htmlFor="line1">Dirección</Label>
            <Input autoComplete="address-line1" placeholder="Calle 00 # 00-00" className="mt-1.5 h-11 bg-white!" {...field('line1')} {...register('line1')} />
            <FieldError id="line1-error" message={errors.line1?.message} />
          </div>
          <div>
            <Label htmlFor="line2" className="flex-wrap gap-x-1.5 gap-y-0.5">
              Apartamento, barrio, conjunto <span className="font-normal text-muted-foreground">(opcional)</span>
            </Label>
            <Input autoComplete="address-line2" className="mt-1.5 h-11 bg-white!" {...field('line2')} {...register('line2')} />
          </div>
          <div>
            <Label htmlFor="notes" className="flex-wrap gap-x-1.5 gap-y-0.5">
              Indicaciones para la entrega <span className="font-normal text-muted-foreground">(opcional)</span>
            </Label>
            <Textarea rows={2} className="mt-1.5 bg-white!" {...field('notes')} {...register('notes')} />
          </div>
          {quote?.shipping && (
            <p className="flex items-start gap-2 rounded-lg bg-rm-sand/60 px-4 py-3 text-sm">
              <Truck className="mt-0.5 size-4 shrink-0 text-rm-gold" />
              <span>
                Entrega estimada: {quote.shipping.estimatedDays}
                {quote.shipping.freeFrom && !quote.shipping.isFree && (
                  <span className="text-muted-foreground"> · Envío gratis desde {formatCOP(quote.shipping.freeFrom)}</span>
                )}
              </span>
            </p>
          )}
        </fieldset>

        <fieldset>
          <legend className="mb-4 font-heading text-2xl">Pago</legend>
          <Controller
            control={control}
            name="paymentMethod"
            render={({ field: f }) => (
              <div role="radiogroup" aria-label="Método de pago" className="grid gap-3">
                {METHODS.filter(m => !m.online || onlinePayments).map(m => {
                  const selected = f.value === m.value;
                  return (
                    <label
                      key={m.value}
                      className={cn(
                        'flex cursor-pointer items-center gap-4 rounded-xl border p-4 transition-colors',
                        selected ? 'border-rm-gold bg-rm-gold/5 ring-1 ring-rm-gold' : 'hover:border-rm-gold/50',
                      )}
                    >
                      <input
                        type="radio"
                        name={f.name}
                        value={m.value}
                        checked={selected}
                        onChange={() => f.onChange(m.value)}
                        className="size-4 accent-rm-gold"
                      />
                      <m.icon className="size-5 shrink-0 text-rm-gold" strokeWidth={1.5} />
                      <span>
                        <span className="block font-medium">{m.title}</span>
                        <span className="block text-sm text-muted-foreground">{m.description}</span>
                      </span>
                    </label>
                  );
                })}
              </div>
            )}
          />
          <FieldError id="paymentMethod-error" message={errors.paymentMethod?.message} />
        </fieldset>
      </div>

      {/* Resumen */}
      <aside className="lg:sticky lg:top-28 lg:self-start">
        <div className="rounded-2xl bg-rm-sand/60 p-6">
          <h2 className="mb-5 font-heading text-2xl">Tu pedido</h2>
          <ul className="space-y-4">
            {items.map(item => {
              const line = quote?.lines.find(l => l.variantId === item.variantId);
              return (
                <li key={item.variantId} className="flex gap-3">
                  <div className="relative size-16 shrink-0 overflow-hidden rounded-lg bg-white">
                    {item.image && <Image src={item.image} alt="" fill sizes="64px" className="object-cover" />}
                    <span className="absolute -top-0 -right-0 grid min-w-5 place-items-center rounded-bl-md bg-rm-navy px-1 text-xs leading-5 text-white">
                      {item.quantity}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="truncate font-medium">{item.name}</p>
                    {item.variantName && <p className="text-muted-foreground">{item.variantName}</p>}
                  </div>
                  <p className="text-sm font-medium">{formatCOP((line?.unitPrice ?? item.price) * item.quantity)}</p>
                </li>
              );
            })}
          </ul>

          <div className="mt-6 flex gap-2">
            <div className="relative flex-1">
              <Tag className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={couponInput}
                onChange={e => setCouponInput(e.target.value.toUpperCase())}
                onKeyDown={e => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    if (couponInput.trim()) setCouponCode(couponInput.trim());
                  }
                }}
                placeholder="Cupón de descuento"
                aria-label="Cupón de descuento"
                className="h-11 bg-white! pl-9 uppercase"
              />
            </div>
            <Button type="button" variant="outline" className="h-11" onClick={() => couponInput.trim() && setCouponCode(couponInput.trim())}>
              Aplicar
            </Button>
          </div>
          {quote?.coupon && couponCode && (
            <div className="mt-2 text-sm">
              {quote.coupon.ok ? (
                <p className="flex items-center justify-between text-success">
                  <span>
                    <strong>{quote.coupon.code}</strong> · {quote.coupon.label}
                  </span>
                  <button
                    type="button"
                    aria-label="Quitar cupón"
                    onClick={() => {
                      setCouponCode(undefined);
                      setCouponInput('');
                    }}
                  >
                    <X className="size-4" />
                  </button>
                </p>
              ) : (
                <p className="text-destructive">{quote.coupon.error}</p>
              )}
            </div>
          )}

          <dl className={cn('mt-6 space-y-2 border-t border-rm-navy/10 pt-5 text-sm transition-opacity', quoting && 'opacity-60')}>
            <div className="flex justify-between">
              <dt>Subtotal</dt>
              <dd>{formatCOP(subtotal)}</dd>
            </div>
            {!!quote?.discount && (
              <div className="flex justify-between text-success">
                <dt>Descuento</dt>
                <dd>−{formatCOP(quote.discount)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt>Envío</dt>
              <dd>
                {quote?.shipping ? (quote.shippingCost ? formatCOP(quote.shippingCost) : 'Gratis') : <span className="text-muted-foreground">Elige tu ciudad</span>}
              </dd>
            </div>
            <div className="flex items-baseline justify-between border-t border-rm-navy/10 pt-3 text-base font-semibold">
              <dt>Total</dt>
              <dd className="text-xl">{formatCOP(quote?.total ?? subtotal)}</dd>
            </div>
          </dl>

          <div className="mt-6 space-y-3 text-xs leading-relaxed text-muted-foreground">
            <Controller
              control={control}
              name="acceptsPolicy"
              render={({ field: f }) => (
                <label className="flex items-start gap-3">
                  <Checkbox
                    checked={f.value === true}
                    onCheckedChange={c => f.onChange(c ? true : undefined)}
                    aria-invalid={Boolean(errors.acceptsPolicy)}
                    className="mt-0.5 bg-white"
                  />
                  <span>
                    Acepto los{' '}
                    <Link href="/legal/terminos" className="underline" target="_blank">
                      términos y condiciones
                    </Link>
                    , la{' '}
                    <Link href="/legal/cambios-y-devoluciones" className="underline" target="_blank">
                      política de cambios y devoluciones
                    </Link>{' '}
                    y el{' '}
                    <Link href="/legal/privacidad" className="underline" target="_blank">
                      tratamiento de mis datos personales
                    </Link>
                    .
                  </span>
                </label>
              )}
            />
            <FieldError id="acceptsPolicy-error" message={errors.acceptsPolicy?.message} />
            <Controller
              control={control}
              name="acceptsMarketing"
              render={({ field: f }) => (
                <label className="flex items-start gap-3">
                  <Checkbox checked={Boolean(f.value)} onCheckedChange={c => f.onChange(Boolean(c))} className="mt-0.5 bg-white" />
                  <span>Quiero recibir novedades y promociones por correo y WhatsApp.</span>
                </label>
              )}
            />
          </div>

          <Button data-primary-cta type="submit" size="xl" className="mt-6 w-full" disabled={submitting || quoting || !quote?.lines.length}>
            {submitting ? <Loader2 className="animate-spin" /> : <Lock />}
            {submitting ? 'Procesando…' : `Confirmar pedido · ${formatCOP(quote?.total ?? subtotal)}`}
          </Button>
          <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
            <Lock className="size-3" /> Pago seguro. No almacenamos datos de tarjetas.
          </p>
        </div>
      </aside>
    </form>
  );
};

const CheckoutSkeleton = () => (
  <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_400px]">
    <div className="space-y-4">
      {Array.from({ length: 6 }, (_, i) => (
        <Skeleton key={i} className="h-11 w-full" />
      ))}
    </div>
    <Skeleton className="h-96 rounded-2xl" />
  </div>
);
