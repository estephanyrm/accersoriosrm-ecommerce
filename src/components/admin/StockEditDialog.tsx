'use client';

import { Loader2, Minus, Pencil, Plus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { toast } from '@/lib/toast';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { editStock } from '@/server/actions/admin-products';
import { selectClass } from './fields';

type Reason = 'MANUAL_ADJUSTMENT' | 'RESTOCK' | 'RETURN';
const digits = (value: string) => value.replace(/\D/g, '').slice(0, 5);

/** Corrige el inventario escribiendo la cantidad real que hay, sin calcular sumas ni restas */
export const StockEditDialog = ({
  variantId,
  label,
  stock,
  lowStockThreshold,
}: {
  variantId: string;
  label: string;
  stock: number;
  lowStockThreshold: number;
}) => {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [count, setCount] = useState(String(stock));
  const [minimum, setMinimum] = useState(String(lowStockThreshold));
  const [reason, setReason] = useState<Reason>('MANUAL_ADJUSTMENT');
  const [note, setNote] = useState('');
  /** Cantidad que se veía al abrir: si alguien compra mientras tanto, el servidor avisa en vez de pisar la venta */
  const [expected, setExpected] = useState(stock);
  const [saving, start] = useTransition();

  const onOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) return;
    setCount(String(stock));
    setMinimum(String(lowStockThreshold));
    setReason('MANUAL_ADJUSTMENT');
    setNote('');
    setExpected(stock);
  };

  const diff = count === '' ? 0 : Number(count) - expected;
  const dirty = count !== '' && minimum !== '' && (diff !== 0 || Number(minimum) !== lowStockThreshold);
  const step = (by: number) => setCount(c => String(Math.min(99_999, Math.max(0, Number(c || 0) + by))));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dirty) return;
    start(async () => {
      const result = await editStock({ variantId, expectedStock: expected, stock: count, lowStockThreshold: minimum, reason, note });
      if (!result.ok) {
        toast.error(result.error);
        if (result.currentStock !== undefined) {
          setExpected(result.currentStock);
          router.refresh();
        }
        return;
      }
      toast.success(`${label}: quedaron ${result.stock}`);
      setOpen(false);
      router.refresh();
    });
  };

  return (
    <>
      <Button type="button" size="sm" variant="outline" onClick={() => onOpenChange(true)} aria-label={`Editar inventario de ${label}`}>
        <Pencil /> Editar
      </Button>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl">Editar inventario</DialogTitle>
            <DialogDescription>{label}</DialogDescription>
          </DialogHeader>
          <form onSubmit={submit} noValidate className="space-y-4">
            <div>
              <Label htmlFor="st-count">¿Cuántas unidades hay de verdad?</Label>
              <div className="mt-1 flex items-center gap-2">
                <Button type="button" variant="outline" className="size-11" onClick={() => step(-1)} disabled={Number(count) <= 0} aria-label="Quitar una unidad">
                  <Minus />
                </Button>
                <Input
                  id="st-count"
                  inputMode="numeric"
                  value={count}
                  onChange={e => setCount(digits(e.target.value))}
                  onFocus={e => e.target.select()}
                  className="h-11 w-24 bg-white! text-center text-lg font-semibold"
                />
                <Button type="button" variant="outline" className="size-11" onClick={() => step(1)} aria-label="Agregar una unidad">
                  <Plus />
                </Button>
              </div>
              <p className="mt-1.5 text-sm text-muted-foreground" aria-live="polite">
                Ahora dice {expected}.{' '}
                {diff !== 0 && (
                  <strong className={diff > 0 ? 'text-emerald-700' : 'text-destructive'}>
                    {diff > 0 ? `Se suman ${diff}` : `Se restan ${-diff}`}
                  </strong>
                )}
              </p>
            </div>
            <div>
              <Label htmlFor="st-reason">¿Por qué cambia?</Label>
              <select id="st-reason" className={selectClass} value={reason} onChange={e => setReason(e.target.value as Reason)}>
                <option value="MANUAL_ADJUSTMENT">Corregir un error, pérdida o daño</option>
                <option value="RESTOCK">Llegó mercancía</option>
                <option value="RETURN">Devolución de un cliente</option>
              </select>
            </div>
            <div>
              <Label htmlFor="st-note">Nota (opcional)</Label>
              <Input id="st-note" value={note} maxLength={300} onChange={e => setNote(e.target.value)} placeholder="Ej. Conté mal al ingresar la mercancía" className="mt-1 bg-white!" />
            </div>
            <div>
              <Label htmlFor="st-min">Avisarme cuando queden</Label>
              <Input id="st-min" inputMode="numeric" value={minimum} onChange={e => setMinimum(digits(e.target.value))} className="mt-1 w-24 bg-white!" />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" variant="ink" disabled={saving || !dirty}>
                {saving && <Loader2 className="animate-spin" />} Guardar
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
};
