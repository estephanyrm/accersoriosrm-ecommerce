'use client';

import { FileText, Loader2, Paperclip, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useRef, useState, useTransition } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { EXPENSE_CATEGORY } from '@/lib/labels';
import { EXPENSE_CATEGORIES, type ExpenseInput } from '@/lib/validation/finance';
import { deleteExpense, saveExpense } from '@/server/actions/admin-finance';

const selectClass =
  'mt-1 h-9 w-full rounded-lg border border-input bg-white px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50';

/** Cuentas de origen frecuentes (se puede escribir otra) */
const ACCOUNTS = ['Efectivo', 'Nequi', 'Daviplata', 'Bancolombia', 'Tarjeta de crédito'];

type Values = Required<Pick<ExpenseInput, 'date' | 'category' | 'description'>> & {
  id?: string;
  amount: string;
  supplier: string;
  sourceAccount: string;
  receiptUrl: string | null;
  receiptPublicId: string | null;
};

/** Crear o editar un egreso en una ventana */
export const ExpenseDialog = ({ expense, today }: { expense?: Values; today: string }) => {
  const router = useRouter();
  const blank: Values = { date: today, category: 'INVENTORY', description: '', amount: '', supplier: '', sourceAccount: '', receiptUrl: null, receiptPublicId: null };
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<Values>(expense ?? blank);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [uploading, setUploading] = useState(false);
  const [saving, start] = useTransition();
  const file = useRef<HTMLInputElement>(null);
  const set = <K extends keyof Values>(key: K, value: Values[K]) => setValues(v => ({ ...v, [key]: value }));

  const onOpenChange = (next: boolean) => {
    setOpen(next);
    if (next) {
      setValues(expense ?? blank);
      setErrors({});
    }
  };

  const upload = async (list: FileList | null) => {
    const f = list?.[0];
    if (!f) return;
    setUploading(true);
    const body = new FormData();
    body.set('file', f);
    body.set('folder', 'egresos');
    const res = await fetch('/api/admin/uploads', { method: 'POST', body });
    const json = (await res.json().catch(() => ({}))) as { url?: string; publicId?: string; error?: string };
    setUploading(false);
    if (file.current) file.current.value = '';
    if (!res.ok || !json.url) return void toast.error(json.error ?? 'No se pudo subir la factura');
    setValues(v => ({ ...v, receiptUrl: json.url!, receiptPublicId: json.publicId ?? null }));
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      const result = await saveExpense(values);
      if (!result.ok) {
        setErrors(result.fieldErrors ?? {});
        return void toast.error(result.error);
      }
      toast.success(expense ? 'Egreso actualizado' : 'Egreso registrado');
      setOpen(false);
      router.refresh();
    });
  };

  const err = (name: string) => (errors[name] ? <p className="mt-1 text-xs text-destructive">{errors[name]}</p> : null);
  const isPdf = values.receiptUrl?.toLowerCase().endsWith('.pdf');

  return (
    <>
      {expense ? (
        <Button type="button" size="icon-sm" variant="ghost" onClick={() => onOpenChange(true)} aria-label={`Editar egreso ${expense.description}`}>
          <Pencil />
        </Button>
      ) : (
        <Button type="button" variant="ink" size="lg" onClick={() => onOpenChange(true)}>
          <Plus /> Registrar egreso
        </Button>
      )}
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl">{expense ? 'Editar egreso' : 'Nuevo egreso'}</DialogTitle>
            <DialogDescription>Todo el dinero que sale del negocio: mercancía, empaques, publicidad, envíos…</DialogDescription>
          </DialogHeader>
          <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="exp-date">Fecha</Label>
              <Input id="exp-date" type="date" max={today} value={values.date} onChange={e => set('date', e.target.value)} className="mt-1 bg-white!" />
              {err('date')}
            </div>
            <div>
              <Label htmlFor="exp-amount">Valor</Label>
              <div className="mt-1 flex items-center rounded-lg border border-input bg-white pl-2.5 text-sm text-muted-foreground focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50">
                $
                <input
                  id="exp-amount"
                  inputMode="numeric"
                  value={values.amount ? Number(values.amount).toLocaleString('es-CO') : ''}
                  onChange={e => set('amount', e.target.value.replace(/\D/g, '').slice(0, 9))}
                  placeholder="0"
                  className="h-9 w-full rounded-r-lg bg-transparent px-2 text-foreground outline-none"
                />
              </div>
              {err('amount')}
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="exp-category">Categoría</Label>
              <select id="exp-category" className={selectClass} value={values.category} onChange={e => set('category', e.target.value as Values['category'])}>
                {EXPENSE_CATEGORIES.map(c => (
                  <option key={c} value={c}>
                    {EXPENSE_CATEGORY[c]}
                  </option>
                ))}
              </select>
              {values.category === 'INVENTORY' && (
                <p className="mt-1 text-xs text-muted-foreground">
                  La mercancía no se resta de la ganancia el día que la compras: su costo se descuenta cuando vendes cada pieza.
                </p>
              )}
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="exp-description">Descripción</Label>
              <Input id="exp-description" value={values.description} onChange={e => set('description', e.target.value)} placeholder="Ej. 20 earcuffs dorados" className="mt-1 bg-white!" />
              {err('description')}
            </div>
            <div>
              <Label htmlFor="exp-supplier">Proveedor (opcional)</Label>
              <Input id="exp-supplier" value={values.supplier} onChange={e => set('supplier', e.target.value)} className="mt-1 bg-white!" />
            </div>
            <div>
              <Label htmlFor="exp-account">Pagado con (opcional)</Label>
              <Input id="exp-account" list="exp-accounts" value={values.sourceAccount} onChange={e => set('sourceAccount', e.target.value)} className="mt-1 bg-white!" />
              <datalist id="exp-accounts">
                {ACCOUNTS.map(a => (
                  <option key={a} value={a} />
                ))}
              </datalist>
            </div>
            <div className="sm:col-span-2">
              <span className="text-sm font-medium">Factura o comprobante (opcional)</span>
              {values.receiptUrl ? (
                <div className="mt-1 flex items-center gap-2 rounded-lg border bg-rm-cream/60 px-3 py-2 text-sm">
                  <FileText className="size-4 text-rm-gold" />
                  <a href={values.receiptUrl} target="_blank" rel="noreferrer" className="flex-1 truncate underline-offset-2 hover:underline">
                    {isPdf ? 'Ver PDF' : 'Ver foto'}
                  </a>
                  <Button type="button" size="icon-xs" variant="ghost" onClick={() => setValues(v => ({ ...v, receiptUrl: null, receiptPublicId: null }))} aria-label="Quitar factura">
                    <X />
                  </Button>
                </div>
              ) : (
                <Button type="button" variant="outline" className="mt-1 w-full" onClick={() => file.current?.click()} disabled={uploading}>
                  {uploading ? <Loader2 className="animate-spin" /> : <Paperclip />} {uploading ? 'Subiendo…' : 'Adjuntar foto o PDF'}
                </Button>
              )}
              <input ref={file} type="file" accept="image/jpeg,image/png,image/webp,application/pdf" hidden onChange={e => upload(e.target.files)} />
            </div>
            <div className="flex justify-end gap-2 sm:col-span-2">
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" variant="ink" disabled={saving || uploading}>
                {saving && <Loader2 className="animate-spin" />} {expense ? 'Guardar cambios' : 'Registrar egreso'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
};

export const DeleteExpenseButton = ({ id, description }: { id: string; description: string }) => {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <Button
      type="button"
      size="icon-sm"
      variant="ghost"
      className="text-destructive"
      disabled={pending}
      aria-label={`Eliminar egreso ${description}`}
      onClick={() =>
        start(async () => {
          if (!window.confirm(`¿Eliminar el egreso "${description}"? No se puede deshacer.`)) return;
          const result = await deleteExpense(id);
          if (!result.ok) return void toast.error(result.error);
          toast.success('Egreso eliminado');
          router.refresh();
        })
      }
    >
      {pending ? <Loader2 className="animate-spin" /> : <Trash2 />}
    </Button>
  );
};
