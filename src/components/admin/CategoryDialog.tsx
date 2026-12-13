'use client';

import { ArrowDown, ArrowUp, Loader2, Pencil, Plus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { toast } from '@/lib/toast';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { slugify } from '@/lib/slug';
import { deleteCategory, moveCategory, saveCategory } from '@/server/actions/admin-categories';
import { DeleteButton, FieldError, ImageField, ToggleField } from './fields';

export type CategoryValues = {
  id?: string;
  name: string;
  slug: string;
  description: string;
  image: string | null;
  seoTitle: string;
  seoDescription: string;
  isActive: boolean;
};

const blank: CategoryValues = { name: '', slug: '', description: '', image: null, seoTitle: '', seoDescription: '', isActive: true };

export const CategoryDialog = ({ category }: { category?: CategoryValues }) => {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<CategoryValues>(category ?? blank);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, start] = useTransition();
  const set = <K extends keyof CategoryValues>(key: K, value: CategoryValues[K]) => setValues(v => ({ ...v, [key]: value }));

  const onOpenChange = (next: boolean) => {
    setOpen(next);
    if (next) {
      setValues(category ?? blank);
      setErrors({});
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      const result = await saveCategory(values);
      if (!result.ok) {
        setErrors(result.fieldErrors ?? {});
        return void toast.error(result.error);
      }
      toast.success(category ? 'Categoría actualizada' : 'Categoría creada');
      setOpen(false);
      router.refresh();
    });
  };

  return (
    <>
      {category ? (
        <Button type="button" size="icon-sm" variant="ghost" onClick={() => onOpenChange(true)} aria-label={`Editar ${category.name}`}>
          <Pencil />
        </Button>
      ) : (
        <Button type="button" variant="ink" size="lg" onClick={() => onOpenChange(true)}>
          <Plus /> Nueva categoría
        </Button>
      )}
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl">{category ? 'Editar categoría' : 'Nueva categoría'}</DialogTitle>
            <DialogDescription>Las categorías organizan la tienda y aparecen en el menú y en la página de inicio.</DialogDescription>
          </DialogHeader>
          <form onSubmit={submit} noValidate className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_200px]">
            <div className="space-y-4">
              <div>
                <Label htmlFor="cat-name">Nombre</Label>
                <Input
                  id="cat-name"
                  value={values.name}
                  onChange={e => setValues(v => ({ ...v, name: e.target.value, ...(!category && { slug: slugify(e.target.value) }) }))}
                  placeholder="Ej. Tobilleras"
                  className="mt-1 bg-white!"
                />
                <FieldError message={errors.name} />
              </div>
              <div>
                <Label htmlFor="cat-slug">Dirección en la tienda</Label>
                <div className="mt-1 flex items-center rounded-lg border border-input bg-white pl-2.5 text-sm text-muted-foreground focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50">
                  accesoriosrm.vercel.app/
                  <input id="cat-slug" value={values.slug} onChange={e => set('slug', e.target.value)} className="h-9 min-w-0 flex-1 rounded-r-lg bg-transparent pr-2 text-foreground outline-none" />
                </div>
                {category && values.slug !== category.slug && (
                  <p className="mt-1 text-xs text-amber-700">Si cambias la dirección, los enlaces que ya compartiste dejarán de funcionar.</p>
                )}
                <FieldError message={errors.slug} />
              </div>
              <div>
                <Label htmlFor="cat-description">Descripción (opcional)</Label>
                <Textarea id="cat-description" rows={3} value={values.description} onChange={e => set('description', e.target.value)} className="mt-1 bg-white" />
                <FieldError message={errors.description} />
              </div>
            </div>
            <ImageField label="Foto" folder="categorias" value={values.image} onChange={url => set('image', url)} hint="Cuadrada, se muestra en la página de inicio." />

            <details className="rounded-lg border bg-rm-cream/50 px-3 py-2 sm:col-span-2">
              <summary className="cursor-pointer text-sm font-medium">Google y redes (opcional)</summary>
              <div className="mt-3 space-y-3 pb-1">
                <div>
                  <Label htmlFor="cat-seo-title">Título para Google</Label>
                  <Input id="cat-seo-title" value={values.seoTitle} onChange={e => set('seoTitle', e.target.value)} placeholder={values.name} className="mt-1 bg-white!" />
                  <p className="mt-1 text-xs text-muted-foreground">{values.seoTitle.length}/70</p>
                  <FieldError message={errors.seoTitle} />
                </div>
                <div>
                  <Label htmlFor="cat-seo-description">Descripción para Google</Label>
                  <Textarea id="cat-seo-description" rows={2} value={values.seoDescription} onChange={e => set('seoDescription', e.target.value)} className="mt-1 bg-white" />
                  <p className="mt-1 text-xs text-muted-foreground">{values.seoDescription.length}/160</p>
                  <FieldError message={errors.seoDescription} />
                </div>
              </div>
            </details>

            <div className="sm:col-span-2">
              <ToggleField id="cat-active" label="Visible en la tienda" hint="Si la ocultas, sus productos tampoco se muestran." checked={values.isActive} onChange={v => set('isActive', v)} />
            </div>

            <div className="flex justify-end gap-2 sm:col-span-2">
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" variant="ink" disabled={saving}>
                {saving && <Loader2 className="animate-spin" />} {category ? 'Guardar cambios' : 'Crear categoría'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
};

export const CategoryRowActions = ({ category, isFirst, isLast }: { category: CategoryValues & { id: string }; isFirst: boolean; isLast: boolean }) => {
  const router = useRouter();
  const [moving, start] = useTransition();
  const move = (direction: 'up' | 'down') =>
    start(async () => {
      const result = await moveCategory(category.id, direction);
      if (!result.ok) return void toast.error(result.error);
      router.refresh();
    });

  return (
    <div className="flex justify-end">
      <Button type="button" size="icon-sm" variant="ghost" disabled={isFirst || moving} onClick={() => move('up')} aria-label={`Subir ${category.name}`}>
        <ArrowUp />
      </Button>
      <Button type="button" size="icon-sm" variant="ghost" disabled={isLast || moving} onClick={() => move('down')} aria-label={`Bajar ${category.name}`}>
        <ArrowDown />
      </Button>
      <CategoryDialog category={category} />
      <DeleteButton
        label={`Eliminar ${category.name}`}
        confirm={`¿Eliminar la categoría "${category.name}"? No se puede deshacer.`}
        action={() => deleteCategory(category.id)}
        success="Categoría eliminada"
      />
    </div>
  );
};
