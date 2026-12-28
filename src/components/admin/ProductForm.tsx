'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowDown, ArrowUp, ImagePlus, Loader2, Plus, Trash2 } from 'lucide-react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useRef, useState, useTransition } from 'react';
import { Controller, useFieldArray, useForm, useWatch, type FieldPath } from 'react-hook-form';
import { toast } from '@/lib/toast';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { FINISH_LABELS } from '@/lib/catalog';
import { formatCOP } from '@/lib/format';
import { slugify } from '@/lib/slug';
import { uploadAdminFile } from '@/lib/upload-client';
import { cn } from '@/lib/utils';
import { productSchema, type ProductData, type ProductInput } from '@/lib/validation/product';
import { saveProduct } from '@/server/actions/admin-products';
import { ProductPicker, type PickerProduct } from './ProductPicker';

const selectClass =
  'mt-1 h-9 w-full rounded-lg border border-input bg-white px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50';

const Section = ({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) => (
  <section className="min-w-0 rounded-xl border bg-white p-5">
    <h2 className="text-lg">{title}</h2>
    {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
    <div className="mt-4 space-y-4">{children}</div>
  </section>
);

export const ProductForm = ({
  defaultValues,
  categories,
  defaultMargin,
  pickerProducts,
}: {
  defaultValues: ProductInput;
  categories: { id: string; name: string }[];
  /** Catálogo para elegir las piezas de "Completa el look" */
  pickerProducts: PickerProduct[];
  /** % de ganancia del negocio (Finanzas) */
  defaultMargin: number;
}) => {
  const router = useRouter();
  const [saving, startSave] = useTransition();
  const [uploading, setUploading] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const isNew = !defaultValues.id;

  const form = useForm<ProductInput, unknown, ProductData>({ resolver: zodResolver(productSchema), defaultValues, mode: 'onTouched' });
  const {
    register,
    control,
    handleSubmit,
    setValue,
    setError,
    getValues,
    formState: { errors, isDirty },
  } = form;
  const variants = useFieldArray({ control, name: 'variants', keyName: 'key' });
  const media = useFieldArray({ control, name: 'media', keyName: 'key' });
  const [price, costPrice] = useWatch({ control, name: ['price', 'costPrice'] });
  const photos = (useWatch({ control, name: 'media' }) ?? []).filter(m => m.type !== 'VIDEO');
  const margin = Number(price) > 0 ? Math.round(((Number(price) - Number(costPrice || 0)) / Number(price)) * 100) : 0;
  const cost = Number(costPrice) || 0;
  /** Precio que deja el % de ganancia del negocio, redondeado hacia arriba a 500 pesos */
  const suggestedPrice = cost > 0 ? Math.ceil(cost / (1 - defaultMargin / 100) / 500) * 500 : 0;

  const err = (path: string) => {
    const parts = path.split('.');
    let node: unknown = errors;
    for (const p of parts) node = (node as Record<string, unknown> | undefined)?.[p];
    const message = (node as { message?: string } | undefined)?.message;
    return message ? <p className="mt-1 text-xs text-destructive">{message}</p> : null;
  };

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploading(true);
    try {
      for (const file of Array.from(files)) {
        try {
          const { url, publicId } = await uploadAdminFile(file);
          media.append({ type: 'IMAGE', url, publicId, alt: getValues('name') });
        } catch (error) {
          toast.error(`${file.name}: ${error instanceof Error ? error.message : 'No se pudo subir'}`);
        }
      }
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = '';
    }
  };

  const onSubmit = (values: ProductInput) =>
    startSave(async () => {
      const result = await saveProduct(values);
      if (!result.ok) {
        for (const [field, message] of Object.entries(result.fieldErrors ?? {})) setError(field as FieldPath<ProductInput>, { message });
        toast.error(result.error);
        return;
      }
      toast.success(isNew ? 'Producto creado' : 'Cambios guardados');
      // Al guardar vuelve a la lista de productos
      form.reset(values);
      router.push('/admin/productos');
      router.refresh();
    });

  return (
    <form onSubmit={handleSubmit(() => onSubmit(getValues()), () => toast.error('Revisa los campos marcados'))} noValidate className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(300px,1fr)]">
      <div className="min-w-0 space-y-6">
        <Section title="Información">
          <div>
            <Label htmlFor="name">Nombre</Label>
            <Input
              id="name"
              className="mt-1 bg-white!"
              {...register('name', {
                onChange: e => {
                  if (isNew) setValue('slug', slugify(e.target.value), { shouldValidate: true });
                },
              })}
            />
            {err('name')}
          </div>
          <div>
            <Label htmlFor="slug">URL del producto</Label>
            <div className="mt-1 flex items-center rounded-lg border bg-rm-cream/60 pl-2.5 text-sm text-muted-foreground">
              /producto/
              <input id="slug" className="h-9 flex-1 rounded-r-lg bg-white px-2 text-foreground outline-none" {...register('slug')} />
            </div>
            {err('slug')}
          </div>
          <div>
            <Label htmlFor="description">Descripción</Label>
            <Textarea id="description" rows={5} className="mt-1 bg-white!" {...register('description')} />
            {err('description')}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="material">Material</Label>
              <Input id="material" placeholder="Acero inoxidable 316L con baño en oro 18k" className="mt-1 bg-white!" {...register('material')} />
            </div>
            <div>
              <Label htmlFor="features">Características (una por línea)</Label>
              <Textarea id="features" rows={3} className="mt-1 bg-white!" {...register('features')} />
            </div>
          </div>
        </Section>

        <Section title="Fotos" description="La primera foto es la portada. JPG, PNG o WEBP hasta 4 MB; se publican optimizadas en WebP.">
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {media.fields.map((m, i) => (
              <li key={m.key} className="group relative overflow-hidden rounded-lg border bg-rm-sand">
                <div className="relative aspect-square">
                  <Image src={m.url} alt="" fill sizes="200px" className="object-cover" />
                  {i === 0 && <span className="absolute top-1.5 left-1.5 rounded bg-rm-navy px-1.5 py-0.5 text-[10px] text-white">Portada</span>}
                </div>
                <div className="flex justify-between bg-white p-1">
                  <div className="flex">
                    <Button type="button" size="icon-sm" variant="ghost" disabled={i === 0} onClick={() => media.move(i, i - 1)} aria-label="Mover antes">
                      <ArrowUp className="-rotate-90" />
                    </Button>
                    <Button type="button" size="icon-sm" variant="ghost" disabled={i === media.fields.length - 1} onClick={() => media.move(i, i + 1)} aria-label="Mover después">
                      <ArrowDown className="-rotate-90" />
                    </Button>
                  </div>
                  <Button type="button" size="icon-sm" variant="ghost" className="text-destructive" onClick={() => media.remove(i)} aria-label="Quitar foto">
                    <Trash2 />
                  </Button>
                </div>
              </li>
            ))}
            <li>
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                disabled={uploading}
                className="flex aspect-square w-full flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed text-sm text-muted-foreground transition-colors hover:border-rm-gold hover:text-foreground"
              >
                {uploading ? <Loader2 className="size-6 animate-spin" /> : <ImagePlus className="size-6" />}
                {uploading ? 'Subiendo…' : 'Agregar fotos'}
              </button>
              <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple hidden onChange={e => upload(e.target.files)} />
            </li>
          </ul>
          {err('media')}
        </Section>

        <Section title="Variantes" description="Tallas, grosores o colores. El stock inicial solo se define al crear la variante; luego se corrige en Inventario con el botón Editar.">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[840px] text-sm">
              <thead className="text-left text-xs text-muted-foreground">
                <tr>
                  <th className="pb-2 font-medium">Nombre</th>
                  <th className="pb-2 font-medium">SKU</th>
                  <th className="pb-2 font-medium">Talla</th>
                  <th className="pb-2 font-medium">Grosor</th>
                  <th className="pb-2 font-medium">Foto</th>
                  <th className="pb-2 font-medium">Precio propio</th>
                  <th className="pb-2 font-medium">Stock</th>
                  <th className="pb-2 font-medium">Mínimo</th>
                  <th className="pb-2 font-medium">Activa</th>
                  <th />
                </tr>
              </thead>
              <tbody className="align-top">
                {variants.fields.map((v, i) => (
                  <tr key={v.key}>
                    <td className="pr-2 pb-2">
                      <Input className="bg-white!" placeholder="Talla 7" aria-label={`Nombre variante ${i + 1}`} {...register(`variants.${i}.name`)} />
                      {err(`variants.${i}.name`)}
                    </td>
                    <td className="pr-2 pb-2">
                      <Input className="bg-white! uppercase" aria-label={`SKU variante ${i + 1}`} {...register(`variants.${i}.sku`)} />
                      {err(`variants.${i}.sku`)}
                    </td>
                    <td className="w-20 pr-2 pb-2">
                      <Input className="bg-white!" aria-label={`Talla variante ${i + 1}`} {...register(`variants.${i}.size`)} />
                    </td>
                    <td className="w-20 pr-2 pb-2">
                      <Input className="bg-white!" aria-label={`Grosor variante ${i + 1}`} {...register(`variants.${i}.thickness`)} />
                    </td>
                    <td className="w-32 pr-2 pb-2">
                      <select
                        className={cn(selectClass, 'mt-0')}
                        aria-label={`Foto de la variante ${i + 1}`}
                        title="La foto que se muestra cuando la clienta elige esta opción"
                        {...register(`variants.${i}.imageUrl`)}
                      >
                        <option value="">Ninguna</option>
                        {photos.map((m, n) => (
                          <option key={m.url} value={m.url}>
                            Foto {n + 1}
                            {n === 0 ? ' (portada)' : ''}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="w-28 pr-2 pb-2">
                      <Input inputMode="numeric" placeholder="Igual" className="bg-white!" aria-label={`Precio propio variante ${i + 1}`} {...register(`variants.${i}.price`)} />
                    </td>
                    <td className="w-20 pr-2 pb-2">
                      <Input inputMode="numeric" className="bg-white!" disabled={Boolean(v.id)} title={v.id ? 'Corrígelo en Inventario con el botón Editar' : undefined} aria-label={`Stock inicial variante ${i + 1}`} {...register(`variants.${i}.stock`)} />
                    </td>
                    <td className="w-16 pr-2 pb-2">
                      <Input inputMode="numeric" className="bg-white!" aria-label={`Stock mínimo variante ${i + 1}`} {...register(`variants.${i}.lowStockThreshold`)} />
                    </td>
                    <td className="pt-2 pr-2 pb-2 text-center">
                      <Controller control={control} name={`variants.${i}.isActive`} render={({ field }) => <Checkbox aria-label={`Variante ${i + 1} activa`} checked={field.value !== false} onCheckedChange={c => field.onChange(Boolean(c))} />} />
                    </td>
                    <td className="pb-2">
                      <Button type="button" size="icon-sm" variant="ghost" className="text-destructive" disabled={variants.fields.length === 1} onClick={() => variants.remove(i)} aria-label="Quitar variante">
                        <Trash2 />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {err('variants')}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              const base = getValues('slug').toUpperCase().slice(0, 12) || 'SKU';
              variants.append({ name: '', sku: `${base}-${variants.fields.length + 1}`, stock: 0, lowStockThreshold: 3, isActive: true });
            }}
          >
            <Plus /> Agregar variante
          </Button>
        </Section>

        <Section title="Información de las pestañas" description="Se muestra en la página del producto.">
          {(
            [
              ['sizeGuide', 'Guía de tallas'],
              ['careInstructions', 'Cuidados de la pieza'],
              ['deliveryInfo', 'Tiempos de entrega'],
            ] as const
          ).map(([name, label]) => (
            <div key={name}>
              <Label htmlFor={name}>{label}</Label>
              <Textarea id={name} rows={3} className="mt-1 bg-white!" {...register(name)} />
            </div>
          ))}
        </Section>

        <Section
          title="Completa el look"
          description="Piezas que se ofrecen junto a esta en su página, para agregarlas en un clic. Si no eliges ninguna, la tienda muestra solas las más vendidas de otras categorías."
        >
          <Controller
            control={control}
            name="complementIds"
            render={({ field }) => (
              <ProductPicker
                id="complementIds"
                options={pickerProducts}
                value={field.value ?? []}
                onChange={field.onChange}
                max={4}
                exclude={defaultValues.id}
              />
            )}
          />
          {err('complementIds')}
        </Section>

        <Section title="SEO" description="Cómo aparece en Google. Si lo dejas vacío se usan el nombre y la descripción.">
          <div>
            <Label htmlFor="seoTitle">Título (máx. 70)</Label>
            <Input id="seoTitle" className="mt-1 bg-white!" {...register('seoTitle')} />
            {err('seoTitle')}
          </div>
          <div>
            <Label htmlFor="seoDescription">Meta descripción (máx. 170)</Label>
            <Textarea id="seoDescription" rows={2} className="mt-1 bg-white!" {...register('seoDescription')} />
            {err('seoDescription')}
          </div>
        </Section>
      </div>

      <aside className="space-y-6 xl:sticky xl:top-6 xl:self-start">
        <Section title="Publicación">
          <div>
            <Label htmlFor="status">Estado</Label>
            <select id="status" className={selectClass} {...register('status')}>
              <option value="DRAFT">Borrador (no visible)</option>
              <option value="ACTIVE">Publicado</option>
              <option value="ARCHIVED">Archivado</option>
            </select>
          </div>
          <div>
            <Label htmlFor="categoryId">Categoría</Label>
            <select id="categoryId" className={selectClass} {...register('categoryId')}>
              <option value="">Selecciona…</option>
              {categories.map(c => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            {err('categoryId')}
          </div>
          <div>
            <Label htmlFor="finish">Acabado del metal</Label>
            <select id="finish" className={selectClass} {...register('finish')}>
              {Object.entries(FINISH_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </Section>

        <Section title="Precio">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="price">Precio de venta</Label>
              <Input id="price" inputMode="numeric" className="mt-1 bg-white!" {...register('price')} />
              {err('price')}
            </div>
            <div>
              <Label htmlFor="compareAtPrice">Precio anterior</Label>
              <Input id="compareAtPrice" inputMode="numeric" placeholder="Opcional" className="mt-1 bg-white!" {...register('compareAtPrice')} />
              {err('compareAtPrice')}
            </div>
          </div>
          <div>
            <Label htmlFor="costPrice">Costo unitario</Label>
            <Input id="costPrice" inputMode="numeric" className="mt-1 bg-white!" {...register('costPrice')} />
            {cost > 0 ? (
              <p className={cn('mt-1 text-xs', margin < 30 ? 'text-amber-700' : 'text-muted-foreground')}>
                Ganancia {formatCOP(Math.max(0, Number(price || 0) - cost))} por unidad · {margin} % del precio
              </p>
            ) : (
              <p className="mt-1 text-xs text-muted-foreground">Sin costo, Finanzas estima la ganancia con tu {defaultMargin} %.</p>
            )}
          </div>
          {suggestedPrice > 0 && suggestedPrice !== Number(price) && (
            <div className="flex items-center justify-between gap-3 rounded-lg bg-rm-cream px-3 py-2 text-sm">
              <span>
                Con tu {defaultMargin} % de ganancia: <strong className="font-medium tabular-nums">{formatCOP(suggestedPrice)}</strong>
              </span>
              <Button type="button" size="sm" variant="outline" onClick={() => setValue('price', suggestedPrice, { shouldDirty: true, shouldValidate: true })}>
                Usar
              </Button>
            </div>
          )}
        </Section>

        <Section title="Vitrinas de la página de inicio">
          {(
            [
              ['isBestSeller', 'Más vendido'],
              ['isNewArrival', 'Novedad'],
              ['isOnSale', 'Oferta de temporada'],
            ] as const
          ).map(([name, label]) => (
            <Controller
              key={name}
              control={control}
              name={name}
              render={({ field }) => (
                <label className="flex items-center gap-2 text-sm">
                  <Checkbox checked={Boolean(field.value)} onCheckedChange={c => field.onChange(Boolean(c))} /> {label}
                </label>
              )}
            />
          ))}
        </Section>

        <Button type="submit" size="xl" variant="ink" className="w-full" disabled={saving || uploading || (!isNew && !isDirty)}>
          {saving && <Loader2 className="animate-spin" />} {isNew ? 'Crear producto' : 'Guardar cambios'}
        </Button>
      </aside>
    </form>
  );
};
