'use client';

import { AlertTriangle, Loader2, Minus, PackagePlus, Plus, Search, Trash2 } from 'lucide-react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useMemo, useState, useTransition } from 'react';
import { toast } from '@/lib/toast';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { formatCOP } from '@/lib/format';
import { OFFLINE_CHANNELS, OFFLINE_PAYMENT_METHODS, PAYMENT_METHOD, SALES_CHANNEL } from '@/lib/labels';
import { cn } from '@/lib/utils';
import type { ManualSaleInput } from '@/lib/validation/finance';
import { createManualSale } from '@/server/actions/admin-finance';

export type SaleProduct = {
  variantId: string;
  name: string;
  variant: string | null;
  sku: string;
  category: string;
  price: number;
  cost: number;
  stock: number;
  image: string | null;
  draft: boolean;
};

type Line = { key: string; variantId: string | null; name: string; quantity: number; unitPrice: number; unitCost: number };

const normalize = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
const digits = (s: string) => Number(s.replace(/\D/g, '').slice(0, 9)) || 0;

const Section = ({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) => (
  <section className="min-w-0 rounded-xl border bg-white p-5">
    <h2 className="text-lg">{title}</h2>
    {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
    <div className="mt-4 space-y-4">{children}</div>
  </section>
);

const Chips = <T extends string>({ value, options, labels, onChange, label }: { value: T; options: readonly T[]; labels: Record<T, string>; onChange: (v: T) => void; label: string }) => (
  <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1.5">
    {options.map(o => (
      <button
        key={o}
        type="button"
        role="radio"
        aria-checked={value === o}
        onClick={() => onChange(o)}
        className={cn(
          'rounded-full border px-3 py-1.5 text-sm transition-colors',
          value === o ? 'border-rm-navy bg-rm-navy text-white' : 'bg-white hover:border-rm-navy/40',
        )}
      >
        {labels[o]}
      </button>
    ))}
  </div>
);

/** Precio en pesos con separador de miles */
const MoneyInput = ({ value, onChange, label, id, className }: { value: number; onChange: (v: number) => void; label: string; id?: string; className?: string }) => (
  <div className={cn('flex items-center rounded-lg border border-input bg-white pl-2 text-sm text-muted-foreground focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50', className)}>
    $
    <input
      id={id}
      inputMode="numeric"
      aria-label={label}
      value={value ? value.toLocaleString('es-CO') : ''}
      placeholder="0"
      onChange={e => onChange(digits(e.target.value))}
      className="h-9 w-full min-w-0 rounded-r-lg bg-transparent px-1.5 text-right text-foreground tabular-nums outline-none"
    />
  </div>
);

export const ManualSaleForm = ({ products, today, defaultMargin }: { products: SaleProduct[]; today: string; defaultMargin: number }) => {
  const router = useRouter();
  const [saving, start] = useTransition();
  const [query, setQuery] = useState('');
  const [lines, setLines] = useState<Line[]>([]);
  const [channel, setChannel] = useState<(typeof OFFLINE_CHANNELS)[number]>('WHATSAPP');
  const [payment, setPayment] = useState<(typeof OFFLINE_PAYMENT_METHODS)[number]>('NEQUI');
  const [date, setDate] = useState(today);
  const [delivered, setDelivered] = useState(true);
  const [customer, setCustomer] = useState({ name: '', phone: '', email: '', city: '' });
  const [discount, setDiscount] = useState(0);
  const [shipping, setShipping] = useState(0);
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const byId = useMemo(() => new Map(products.map(p => [p.variantId, p])), [products]);
  const results = useMemo(() => {
    const q = normalize(query.trim());
    if (!q) return [];
    return products.filter(p => normalize(`${p.name} ${p.variant ?? ''} ${p.sku} ${p.category}`).includes(q)).slice(0, 8);
  }, [products, query]);

  const add = (p: SaleProduct) => {
    setLines(ls => {
      const found = ls.find(l => l.variantId === p.variantId);
      if (found) return ls.map(l => (l === found ? { ...l, quantity: l.quantity + 1 } : l));
      return [...ls, { key: p.variantId, variantId: p.variantId, name: p.name, quantity: 1, unitPrice: p.price, unitCost: p.cost }];
    });
    setQuery('');
  };
  const addCustom = () =>
    setLines(ls => [...ls, { key: `libre-${Date.now()}`, variantId: null, name: '', quantity: 1, unitPrice: 0, unitCost: 0 }]);
  const update = (key: string, patch: Partial<Line>) => setLines(ls => ls.map(l => (l.key === key ? { ...l, ...patch } : l)));
  const remove = (key: string) => setLines(ls => ls.filter(l => l.key !== key));

  const subtotal = lines.reduce((a, l) => a + l.unitPrice * l.quantity, 0);
  // Piezas sin costo: se estima con el % de ganancia del negocio, igual que en Finanzas
  const cost = lines.reduce((a, l) => a + (l.unitCost > 0 ? l.unitCost : Math.round((l.unitPrice * (100 - defaultMargin)) / 100)) * l.quantity, 0);
  const missingCost = lines.some(l => l.unitCost === 0 && l.unitPrice > 0);
  const total = Math.max(0, subtotal - discount) + shipping;
  const profit = subtotal - discount - cost;
  const overStock = lines.filter(l => l.variantId && l.quantity > (byId.get(l.variantId)?.stock ?? 0));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!lines.length) return void toast.error('Agrega al menos una pieza');
    start(async () => {
      const payload: ManualSaleInput = {
        date,
        channel,
        paymentMethod: payment,
        delivered,
        customerName: customer.name,
        customerPhone: customer.phone,
        customerEmail: customer.email,
        city: customer.city,
        discount,
        shippingCost: shipping,
        note,
        lines: lines.map(l => ({ variantId: l.variantId ?? '', name: l.name, quantity: l.quantity, unitPrice: l.unitPrice, unitCost: l.unitCost })),
      };
      const result = await createManualSale(payload);
      if (!result.ok) {
        setErrors(result.fieldErrors ?? {});
        return void toast.error(result.error);
      }
      toast.success(`Venta ${result.label} registrada`);
      router.push(`/admin/pedidos/${result.orderId}`);
    });
  };

  const err = (name: string) => (errors[name] ? <p className="mt-1 text-xs text-destructive">{errors[name]}</p> : null);

  return (
    <form onSubmit={submit} noValidate className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(320px,1fr)]">
      <div className="min-w-0 space-y-6">
        <Section title="Piezas vendidas">
          <div className="relative">
            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  if (results[0]) add(results[0]);
                }
                if (e.key === 'Escape') setQuery('');
              }}
              placeholder="Busca por nombre, referencia o categoría"
              aria-label="Buscar producto"
              role="combobox"
              aria-expanded={results.length > 0}
              aria-controls="sale-results"
              className="h-11 w-full rounded-lg border bg-white pr-3 pl-9 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
            />
            {query.trim() && (
              <ul id="sale-results" role="listbox" className="absolute inset-x-0 top-full z-20 mt-1 max-h-96 overflow-y-auto rounded-lg border bg-white shadow-lg">
                {results.map(p => (
                  <li key={p.variantId} role="option" aria-selected={false}>
                    <button type="button" onClick={() => add(p)} className="flex w-full items-center gap-3 px-3 py-2 text-left text-sm hover:bg-rm-cream">
                      <span className="relative size-10 shrink-0 overflow-hidden rounded-md bg-rm-sand">
                        {p.image && <Image src={p.image} alt="" fill sizes="40px" className="object-cover" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">
                          {p.name}
                          {p.variant && <span className="font-normal text-muted-foreground"> · {p.variant}</span>}
                        </span>
                        <span className="block text-xs text-muted-foreground">
                          {p.category} · {p.sku}
                          {p.draft && ' · borrador'}
                        </span>
                      </span>
                      <span className="text-right">
                        <span className="block tabular-nums">{formatCOP(p.price)}</span>
                        <span className={cn('block text-xs', p.stock === 0 ? 'text-destructive' : 'text-muted-foreground')}>
                          {p.stock === 0 ? 'Agotado' : `${p.stock} en stock`}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
                {results.length === 0 && <li className="px-3 py-4 text-sm text-muted-foreground">No encontramos “{query}”. Agrégala como pieza fuera del catálogo.</li>}
              </ul>
            )}
          </div>

          {lines.length === 0 ? (
            <p className="rounded-lg border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">Busca las piezas que vendiste y tócalas para agregarlas.</p>
          ) : (
            <ul className="divide-y rounded-lg border">
              {lines.map((l, i) => {
                const p = l.variantId ? byId.get(l.variantId) : undefined;
                const short = p && l.quantity > p.stock;
                return (
                  <li key={l.key} className="flex flex-wrap items-center gap-3 p-3">
                    <span className="relative size-12 shrink-0 overflow-hidden rounded-md bg-rm-sand">
                      {p?.image ? <Image src={p.image} alt="" fill sizes="48px" className="object-cover" /> : <PackagePlus className="m-3 size-6 text-muted-foreground" />}
                    </span>
                    <div className="min-w-40 flex-1">
                      {p ? (
                        <>
                          <p className="text-sm font-medium">
                            {p.name}
                            {p.variant && <span className="font-normal text-muted-foreground"> · {p.variant}</span>}
                          </p>
                          <p className={cn('text-xs', short ? 'text-destructive' : 'text-muted-foreground')}>
                            {short ? `Solo hay ${p.stock} en inventario` : `${p.stock} en stock`}
                          </p>
                        </>
                      ) : (
                        <>
                          <Input value={l.name} onChange={e => update(l.key, { name: e.target.value })} placeholder="Nombre de la pieza" aria-label={`Nombre de la pieza ${i + 1}`} className="bg-white!" />
                          {err(`lines.${i}.name`)}
                          <div className="mt-1.5 flex items-center gap-2 text-xs text-muted-foreground">
                            Costo
                            <MoneyInput value={l.unitCost} onChange={v => update(l.key, { unitCost: v })} label={`Costo de la pieza ${i + 1}`} className="w-28" />
                          </div>
                        </>
                      )}
                    </div>
                    <div className="flex items-center rounded-lg border">
                      <Button type="button" size="icon-sm" variant="ghost" onClick={() => update(l.key, { quantity: Math.max(1, l.quantity - 1) })} aria-label="Restar una">
                        <Minus />
                      </Button>
                      <input
                        inputMode="numeric"
                        value={l.quantity}
                        onChange={e => update(l.key, { quantity: Math.max(1, Math.min(1000, digits(e.target.value))) })}
                        aria-label={`Cantidad de ${l.name || 'la pieza'}`}
                        className="h-8 w-10 bg-transparent text-center text-sm tabular-nums outline-none"
                      />
                      <Button type="button" size="icon-sm" variant="ghost" onClick={() => update(l.key, { quantity: l.quantity + 1 })} aria-label="Sumar una">
                        <Plus />
                      </Button>
                    </div>
                    <MoneyInput value={l.unitPrice} onChange={v => update(l.key, { unitPrice: v })} label={`Precio unitario de ${l.name || 'la pieza'}`} className="w-32" />
                    <span className="w-24 text-right text-sm font-medium tabular-nums">{formatCOP(l.unitPrice * l.quantity)}</span>
                    <Button type="button" size="icon-sm" variant="ghost" className="text-destructive" onClick={() => remove(l.key)} aria-label={`Quitar ${l.name || 'pieza'}`}>
                      <Trash2 />
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
          {err('lines')}
          <Button type="button" variant="outline" size="sm" onClick={addCustom}>
            <PackagePlus /> Pieza que no está en el catálogo
          </Button>
        </Section>

        <Section title="Detalles de la venta">
          <div>
            <span className="text-sm font-medium">Canal</span>
            <div className="mt-1.5">
              <Chips value={channel} options={OFFLINE_CHANNELS} labels={SALES_CHANNEL} onChange={setChannel} label="Canal de venta" />
            </div>
          </div>
          <div>
            <span className="text-sm font-medium">Medio de pago</span>
            <div className="mt-1.5">
              <Chips value={payment} options={OFFLINE_PAYMENT_METHODS} labels={PAYMENT_METHOD} onChange={setPayment} label="Medio de pago" />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="sale-date">Fecha de la venta</Label>
              <Input id="sale-date" type="date" max={today} value={date} onChange={e => setDate(e.target.value)} className="mt-1 bg-white!" />
              {err('date')}
            </div>
            <label className="flex items-center gap-2 self-end pb-2 text-sm">
              <Checkbox checked={delivered} onCheckedChange={c => setDelivered(Boolean(c))} />
              Ya se entregó
              <span className="text-xs text-muted-foreground">(si falta enviarla, queda en Pagados)</span>
            </label>
          </div>
          <div>
            <Label htmlFor="sale-note">Nota interna (opcional)</Label>
            <Textarea id="sale-note" rows={2} value={note} onChange={e => setNote(e.target.value)} placeholder="Ej. la recogió en la feria de Pereira" className="mt-1 bg-white!" />
          </div>
        </Section>

        <Section title="Cliente" description="Opcional. Si pones correo o celular, la venta queda en su historial.">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="sale-name">Nombre</Label>
              <Input id="sale-name" value={customer.name} onChange={e => setCustomer(c => ({ ...c, name: e.target.value }))} className="mt-1 bg-white!" autoComplete="off" />
            </div>
            <div>
              <Label htmlFor="sale-phone">Celular</Label>
              <Input id="sale-phone" inputMode="tel" value={customer.phone} onChange={e => setCustomer(c => ({ ...c, phone: e.target.value }))} placeholder="300 123 4567" className="mt-1 bg-white!" autoComplete="off" />
              {err('customerPhone')}
            </div>
            <div>
              <Label htmlFor="sale-email">Correo</Label>
              <Input id="sale-email" type="email" value={customer.email} onChange={e => setCustomer(c => ({ ...c, email: e.target.value }))} className="mt-1 bg-white!" autoComplete="off" />
              {err('customerEmail')}
            </div>
            <div>
              <Label htmlFor="sale-city">Ciudad</Label>
              <Input id="sale-city" value={customer.city} onChange={e => setCustomer(c => ({ ...c, city: e.target.value }))} className="mt-1 bg-white!" autoComplete="off" />
            </div>
          </div>
        </Section>
      </div>

      <aside className="space-y-4 xl:sticky xl:top-6 xl:self-start">
        <Section title="Resumen">
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Subtotal</dt>
              <dd className="tabular-nums">{formatCOP(subtotal)}</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt>
                <label htmlFor="sale-discount" className="text-muted-foreground">
                  Descuento
                </label>
              </dt>
              <dd>
                <MoneyInput id="sale-discount" value={discount} onChange={setDiscount} label="Descuento" className="w-32" />
              </dd>
            </div>
            {err('discount')}
            <div className="flex items-center justify-between gap-3">
              <dt>
                <label htmlFor="sale-shipping" className="text-muted-foreground">
                  Envío cobrado
                </label>
              </dt>
              <dd>
                <MoneyInput id="sale-shipping" value={shipping} onChange={setShipping} label="Envío cobrado" className="w-32" />
              </dd>
            </div>
            <div className="flex items-baseline justify-between border-t pt-3">
              <dt className="font-medium">Total recibido</dt>
              <dd className="font-heading text-2xl tabular-nums">{formatCOP(total)}</dd>
            </div>
          </dl>
          <div className="rounded-lg bg-rm-cream px-3 py-2.5 text-sm">
            <div className="flex justify-between">
              <span>{missingCost ? 'Ganancia estimada' : 'Ganancia de las piezas'}</span>
              <span className={cn('font-semibold tabular-nums', profit < 0 && 'text-destructive')}>{formatCOP(profit)}</span>
            </div>
            {subtotal > 0 && (
              <p className="mt-0.5 text-xs text-muted-foreground">
                {missingCost
                  ? `Algunas piezas no tienen costo registrado: se estima con tu ${defaultMargin} % de ganancia.`
                  : `Margen ${Math.round((profit / Math.max(1, subtotal - discount)) * 100)} % sobre lo vendido`}
              </p>
            )}
          </div>
          {overStock.length > 0 && (
            <p className="flex gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
              <AlertTriangle className="size-4 shrink-0" />
              Hay piezas con más cantidad que el inventario. Registra primero la entrada en Inventario o ajusta la cantidad.
            </p>
          )}
        </Section>
        <Button type="submit" size="xl" variant="ink" className="w-full" disabled={saving || !lines.length}>
          {saving && <Loader2 className="animate-spin" />} Registrar venta
        </Button>
      </aside>
    </form>
  );
};
