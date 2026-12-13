'use client';

import { Loader2, Pencil, Plus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { toast } from '@/lib/toast';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import { COUPON_TYPES } from '@/lib/validation/admin';
import { deleteCoupon, saveCoupon, setCouponActive } from '@/server/actions/admin-coupons';
import { DeleteButton, FieldError, MoneyInput, ToggleField } from './fields';

type CouponType = (typeof COUPON_TYPES)[number];

export type CouponValues = {
  id?: string;
  code: string;
  description: string;
  type: CouponType;
  value: string;
  minSubtotal: string;
  startsAt: string;
  endsAt: string;
  usageLimit: string;
  firstOrderOnly: boolean;
  isActive: boolean;
};

const TYPE_LABEL: Record<CouponType, { title: string; hint: string }> = {
  PERCENTAGE: { title: 'Porcentaje', hint: 'Ej. 10 % de descuento' },
  FIXED_AMOUNT: { title: 'Valor fijo', hint: 'Ej. $ 10.000 menos' },
  FREE_SHIPPING: { title: 'Envío gratis', hint: 'No cobra el envío' },
};

const blank: CouponValues = {
  code: '',
  description: '',
  type: 'PERCENTAGE',
  value: '',
  minSubtotal: '',
  startsAt: '',
  endsAt: '',
  usageLimit: '',
  firstOrderOnly: false,
  isActive: true,
};

export const CouponDialog = ({ coupon, today }: { coupon?: CouponValues; today: string }) => {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<CouponValues>(coupon ?? blank);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, start] = useTransition();
  const set = <K extends keyof CouponValues>(key: K, value: CouponValues[K]) => setValues(v => ({ ...v, [key]: value }));

  const onOpenChange = (next: boolean) => {
    setOpen(next);
    if (next) {
      setValues(coupon ?? blank);
      setErrors({});
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      const result = await saveCoupon({ ...values, value: values.value || '0', minSubtotal: values.minSubtotal || '0' });
      if (!result.ok) {
        setErrors(result.fieldErrors ?? {});
        return void toast.error(result.error);
      }
      toast.success(coupon ? 'Cupón actualizado' : 'Cupón creado');
      setOpen(false);
      router.refresh();
    });
  };

  return (
    <>
      {coupon ? (
        <Button type="button" size="icon-sm" variant="ghost" onClick={() => onOpenChange(true)} aria-label={`Editar cupón ${coupon.code}`}>
          <Pencil />
        </Button>
      ) : (
        <Button type="button" variant="ink" size="lg" onClick={() => onOpenChange(true)}>
          <Plus /> Nuevo cupón
        </Button>
      )}
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl">{coupon ? 'Editar cupón' : 'Nuevo cupón'}</DialogTitle>
            <DialogDescription>Tus clientas escriben el código al pagar para recibir el descuento.</DialogDescription>
          </DialogHeader>
          <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label htmlFor="cp-code">Código</Label>
              <Input
                id="cp-code"
                value={values.code}
                onChange={e => set('code', e.target.value.toUpperCase().replace(/\s/g, ''))}
                placeholder="Ej. AMOR15"
                className="mt-1 bg-white! font-mono tracking-wider"
                autoCapitalize="characters"
              />
              <FieldError message={errors.code} />
            </div>

            <fieldset className="sm:col-span-2">
              <legend className="text-sm font-medium">Tipo de descuento</legend>
              <div className="mt-1 grid grid-cols-3 gap-2">
                {COUPON_TYPES.map(t => (
                  <label
                    key={t}
                    className={cn(
                      'cursor-pointer rounded-lg border bg-white px-3 py-2 text-sm transition-colors has-focus-visible:ring-3 has-focus-visible:ring-ring/50',
                      values.type === t ? 'border-rm-navy ring-1 ring-rm-navy' : 'hover:border-rm-navy/40',
                    )}
                  >
                    <input type="radio" name="cp-type" value={t} checked={values.type === t} onChange={() => set('type', t)} className="sr-only" />
                    <span className="block font-medium">{TYPE_LABEL[t].title}</span>
                    <span className="block text-xs text-muted-foreground">{TYPE_LABEL[t].hint}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            {values.type !== 'FREE_SHIPPING' && (
              <div>
                <Label htmlFor="cp-value">{values.type === 'PERCENTAGE' ? 'Porcentaje' : 'Valor del descuento'}</Label>
                {values.type === 'PERCENTAGE' ? (
                  <div className="mt-1 flex items-center rounded-lg border border-input bg-white pr-2.5 text-sm text-muted-foreground focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50">
                    <input
                      id="cp-value"
                      inputMode="numeric"
                      value={values.value}
                      onChange={e => set('value', e.target.value.replace(/\D/g, '').slice(0, 2))}
                      placeholder="10"
                      className="h-9 w-full rounded-l-lg bg-transparent px-2.5 text-foreground outline-none"
                    />
                    %
                  </div>
                ) : (
                  <MoneyInput id="cp-value" value={values.value} onChange={v => set('value', v)} />
                )}
                <FieldError message={errors.value} />
              </div>
            )}
            <div>
              <Label htmlFor="cp-min">Compra mínima (opcional)</Label>
              <MoneyInput id="cp-min" value={values.minSubtotal} onChange={v => set('minSubtotal', v)} />
              <FieldError message={errors.minSubtotal} />
            </div>

            <div>
              <Label htmlFor="cp-start">Válido desde (opcional)</Label>
              <Input id="cp-start" type="date" value={values.startsAt} onChange={e => set('startsAt', e.target.value)} className="mt-1 bg-white!" />
              <FieldError message={errors.startsAt} />
            </div>
            <div>
              <Label htmlFor="cp-end">Válido hasta (opcional)</Label>
              <Input id="cp-end" type="date" min={values.startsAt || today} value={values.endsAt} onChange={e => set('endsAt', e.target.value)} className="mt-1 bg-white!" />
              <FieldError message={errors.endsAt} />
            </div>

            <div>
              <Label htmlFor="cp-limit">Límite de usos (opcional)</Label>
              <Input
                id="cp-limit"
                inputMode="numeric"
                value={values.usageLimit}
                onChange={e => set('usageLimit', e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="Ilimitado"
                className="mt-1 bg-white!"
              />
              <FieldError message={errors.usageLimit} />
            </div>
            <div>
              <Label htmlFor="cp-description">Nota interna (opcional)</Label>
              <Input id="cp-description" value={values.description} onChange={e => set('description', e.target.value)} placeholder="Ej. Campaña día de la madre" className="mt-1 bg-white!" />
              <FieldError message={errors.description} />
            </div>

            <div className="grid gap-2 sm:col-span-2">
              <ToggleField id="cp-first" label="Solo para la primera compra" hint="Se valida con el correo de la clienta." checked={values.firstOrderOnly} onChange={v => set('firstOrderOnly', v)} />
              <ToggleField id="cp-active" label="Activo" hint="Si lo desactivas, el código deja de funcionar." checked={values.isActive} onChange={v => set('isActive', v)} />
            </div>

            <div className="flex justify-end gap-2 sm:col-span-2">
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" variant="ink" disabled={saving}>
                {saving && <Loader2 className="animate-spin" />} {coupon ? 'Guardar cambios' : 'Crear cupón'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
};

export const CouponActiveSwitch = ({ id, code, isActive }: { id: string; code: string; isActive: boolean }) => {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <Switch
      checked={isActive}
      disabled={pending}
      aria-label={`${isActive ? 'Desactivar' : 'Activar'} cupón ${code}`}
      onCheckedChange={checked =>
        start(async () => {
          const result = await setCouponActive(id, checked);
          if (!result.ok) return void toast.error(result.error);
          toast.success(checked ? `${code} activado` : `${code} desactivado`);
          router.refresh();
        })
      }
    />
  );
};

export const CouponRowActions = ({ coupon, today }: { coupon: CouponValues & { id: string }; today: string }) => (
  <div className="flex justify-end">
    <CouponDialog coupon={coupon} today={today} />
    <DeleteButton
      label={`Eliminar cupón ${coupon.code}`}
      confirm={`¿Eliminar el cupón ${coupon.code}? No se puede deshacer.`}
      action={() => deleteCoupon(coupon.id)}
      success="Cupón eliminado"
    />
  </div>
);
