'use client';

import { ArrowDown, ArrowUp, Loader2, Pencil, Plus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/lib/toast';
import { deleteShopLook, moveShopLook, saveShopLook } from '@/server/actions/admin-looks';
import { DeleteButton, FieldError, ImageField, ToggleField } from './fields';
import { ProductPicker, type PickerProduct } from './ProductPicker';

export type ShopLookValues = {
  id?: string;
  imageUrl: string | null;
  alt: string;
  productIds: string[];
  isActive: boolean;
};

const blank: ShopLookValues = { imageUrl: null, alt: '', productIds: [], isActive: true };

export const ShopLookDialog = ({ look, products }: { look?: ShopLookValues; products: PickerProduct[] }) => {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<ShopLookValues>(look ?? blank);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, start] = useTransition();
  const set = <K extends keyof ShopLookValues>(key: K, value: ShopLookValues[K]) => setValues(v => ({ ...v, [key]: value }));

  const onOpenChange = (next: boolean) => {
    setOpen(next);
    if (next) {
      setValues(look ?? blank);
      setErrors({});
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      const result = await saveShopLook(values);
      if (!result.ok) {
        setErrors(result.fieldErrors ?? {});
        return void toast.error(result.error);
      }
      toast.success(look ? 'Look actualizado' : 'Look creado');
      setOpen(false);
      router.refresh();
    });
  };

  return (
    <>
      {look ? (
        <Button type="button" size="icon-sm" variant="ghost" onClick={() => onOpenChange(true)} aria-label="Editar look">
          <Pencil />
        </Button>
      ) : (
        <Button type="button" variant="ink" size="lg" onClick={() => onOpenChange(true)}>
          <Plus /> Nuevo look
        </Button>
      )}
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl">{look ? 'Editar look' : 'Nuevo look'}</DialogTitle>
            <DialogDescription>Una foto con las piezas que lleva. En la tienda, el botón de la bolsa muestra estas piezas para agregarlas.</DialogDescription>
          </DialogHeader>
          <form onSubmit={submit} noValidate className="grid gap-6 md:grid-cols-[240px_minmax(0,1fr)]">
            <div className="space-y-2">
              <ImageField
                label="Foto"
                folder="looks"
                aspect="aspect-[4/5]"
                value={values.imageUrl}
                onChange={url => set('imageUrl', url)}
                hint="Vertical (4:5), con la modelo usando las piezas."
              />
              <FieldError message={errors.imageUrl} />
            </div>
            <div className="space-y-5">
              <div>
                <Label htmlFor="sl-alt">Descripción de la foto</Label>
                <Textarea
                  id="sl-alt"
                  rows={2}
                  value={values.alt}
                  onChange={e => set('alt', e.target.value)}
                  placeholder="Modelo con blusa azul, aretes de flor y pulsera dorada"
                  className="mt-1 bg-white"
                />
                <p className="mt-1 text-xs text-muted-foreground">La leen los lectores de pantalla y Google; no se muestra en la foto.</p>
                <FieldError message={errors.alt} />
              </div>
              <div>
                <Label htmlFor="sl-products">Piezas del look</Label>
                <p className="mb-2 text-xs text-muted-foreground">Hasta 6, en el orden en que quieres que aparezcan.</p>
                <ProductPicker id="sl-products" options={products} value={values.productIds} onChange={ids => set('productIds', ids)} max={6} />
                <FieldError message={errors.productIds} />
              </div>
              <ToggleField id="sl-active" label="Mostrar en la página de inicio" checked={values.isActive} onChange={v => set('isActive', v)} />
            </div>
            <div className="flex justify-end gap-2 md:col-span-2">
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" variant="ink" disabled={saving}>
                {saving && <Loader2 className="animate-spin" />} {look ? 'Guardar cambios' : 'Crear look'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
};

export const ShopLookRowActions = ({
  look,
  products,
  isFirst,
  isLast,
}: {
  look: ShopLookValues & { id: string };
  products: PickerProduct[];
  isFirst: boolean;
  isLast: boolean;
}) => {
  const router = useRouter();
  const [moving, start] = useTransition();
  const move = (direction: 'up' | 'down') =>
    start(async () => {
      const result = await moveShopLook(look.id, direction);
      if (!result.ok) return void toast.error(result.error);
      router.refresh();
    });

  return (
    <div className="flex items-center justify-end gap-1">
      <Button type="button" size="icon-sm" variant="ghost" disabled={isFirst || moving} onClick={() => move('up')} aria-label="Subir">
        <ArrowUp />
      </Button>
      <Button type="button" size="icon-sm" variant="ghost" disabled={isLast || moving} onClick={() => move('down')} aria-label="Bajar">
        <ArrowDown />
      </Button>
      <ShopLookDialog look={look} products={products} />
      <DeleteButton label="Eliminar look" confirm="¿Eliminar este look? La foto también se borra." action={() => deleteShopLook(look.id)} success="Look eliminado" />
    </div>
  );
};
