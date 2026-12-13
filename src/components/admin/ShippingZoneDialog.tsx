'use client';

import { Loader2, Pencil, Plus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { toast } from '@/lib/toast';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { DEPARTMENT_NAMES, DEPARTMENTS } from '@/lib/colombia';
import { deleteShippingZone, saveShippingZone } from '@/server/actions/admin-shipping';
import { DeleteButton, FieldError, MoneyInput, selectClass, ToggleField } from './fields';

export type ShippingZoneValues = {
  id?: string;
  department: string;
  city: string;
  price: string;
  freeFrom: string;
  estimatedDays: string;
  isActive: boolean;
};

const blank: ShippingZoneValues = { department: '', city: '', price: '', freeFrom: '', estimatedDays: '', isActive: true };
const DAYS = ['1 día hábil', '1 a 2 días hábiles', '2 a 3 días hábiles', '3 a 6 días hábiles', '5 a 8 días hábiles'];

export const ShippingZoneDialog = ({ zone }: { zone?: ShippingZoneValues }) => {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<ShippingZoneValues>(zone ?? blank);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, start] = useTransition();
  const set = <K extends keyof ShippingZoneValues>(key: K, value: ShippingZoneValues[K]) => setValues(v => ({ ...v, [key]: value }));
  const isDefault = values.department === '*';
  const lockedDefault = zone?.department === '*';

  const onOpenChange = (next: boolean) => {
    setOpen(next);
    if (next) {
      setValues(zone ?? blank);
      setErrors({});
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      const result = await saveShippingZone({ ...values, price: values.price || '0' });
      if (!result.ok) {
        setErrors(result.fieldErrors ?? {});
        return void toast.error(result.error);
      }
      toast.success(zone ? 'Tarifa actualizada' : 'Tarifa creada');
      setOpen(false);
      router.refresh();
    });
  };

  return (
    <>
      {zone ? (
        <Button type="button" size="icon-sm" variant="ghost" onClick={() => onOpenChange(true)} aria-label="Editar tarifa">
          <Pencil />
        </Button>
      ) : (
        <Button type="button" variant="ink" size="lg" onClick={() => onOpenChange(true)}>
          <Plus /> Nueva tarifa
        </Button>
      )}
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl">{zone ? 'Editar tarifa de envío' : 'Nueva tarifa de envío'}</DialogTitle>
            <DialogDescription>Deja la ciudad vacía para cobrar lo mismo en todo el departamento.</DialogDescription>
          </DialogHeader>
          <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="sz-dep">Departamento</Label>
              <select
                id="sz-dep"
                className={selectClass}
                value={values.department}
                disabled={lockedDefault}
                onChange={e => setValues(v => ({ ...v, department: e.target.value, city: '' }))}
              >
                <option value="" disabled>
                  Elige…
                </option>
                <option value="*">Resto del país</option>
                {DEPARTMENT_NAMES.map(d => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
              <FieldError message={errors.department} />
            </div>
            <div>
              <Label htmlFor="sz-city">Ciudad (opcional)</Label>
              <Input
                id="sz-city"
                list="sz-cities"
                value={isDefault ? '' : values.city}
                disabled={isDefault || !values.department}
                onChange={e => set('city', e.target.value)}
                placeholder={isDefault ? 'Todas' : 'Todo el departamento'}
                className="mt-1 bg-white!"
              />
              <datalist id="sz-cities">
                {(DEPARTMENTS[values.department] ?? []).map(c => (
                  <option key={c} value={c} />
                ))}
              </datalist>
              <FieldError message={errors.city} />
            </div>
            <div>
              <Label htmlFor="sz-price">Costo del envío</Label>
              <MoneyInput id="sz-price" value={values.price} onChange={v => set('price', v)} />
              <FieldError message={errors.price} />
            </div>
            <div>
              <Label htmlFor="sz-free">Gratis desde (opcional)</Label>
              <MoneyInput id="sz-free" value={values.freeFrom} onChange={v => set('freeFrom', v)} placeholder="Siempre se cobra" />
              <FieldError message={errors.freeFrom} />
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="sz-days">Tiempo de entrega</Label>
              <Input id="sz-days" list="sz-days-list" value={values.estimatedDays} onChange={e => set('estimatedDays', e.target.value)} placeholder="Ej. 2 a 3 días hábiles" className="mt-1 bg-white!" />
              <datalist id="sz-days-list">
                {DAYS.map(d => (
                  <option key={d} value={d} />
                ))}
              </datalist>
              <FieldError message={errors.estimatedDays} />
            </div>
            {!lockedDefault && (
              <div className="sm:col-span-2">
                <ToggleField id="sz-active" label="Activa" hint="Si la desactivas, se usa la tarifa del departamento o la del resto del país." checked={values.isActive} onChange={v => set('isActive', v)} />
              </div>
            )}
            <div className="flex justify-end gap-2 sm:col-span-2">
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" variant="ink" disabled={saving}>
                {saving && <Loader2 className="animate-spin" />} {zone ? 'Guardar cambios' : 'Crear tarifa'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
};

export const ShippingZoneRowActions = ({ zone, label }: { zone: ShippingZoneValues & { id: string }; label: string }) => (
  <div className="flex justify-end">
    <ShippingZoneDialog zone={zone} />
    {zone.department !== '*' && (
      <DeleteButton
        label={`Eliminar tarifa de ${label}`}
        confirm={`¿Eliminar la tarifa de ${label}? Esos pedidos pasarán a cobrar la tarifa general.`}
        action={() => deleteShippingZone(zone.id)}
        success="Tarifa eliminada"
      />
    )}
  </div>
);
