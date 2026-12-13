'use client';

import { ArrowDown, ArrowUp, Loader2, Pencil, Plus, Star } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { toast } from '@/lib/toast';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { deleteHeroSlide, moveHeroSlide, saveHeroSlide } from '@/server/actions/admin-hero';
import { DeleteButton, FieldError, ImageField, ToggleField } from './fields';

export type HeroSlideValues = {
  id?: string;
  title: string;
  highlight: string;
  subtitle: string;
  ctaLabel: string;
  ctaHref: string;
  mediaUrl: string | null;
  isActive: boolean;
};

const blank: HeroSlideValues = { title: '', highlight: '', subtitle: '', ctaLabel: 'Descubre la colección', ctaHref: '/tienda', mediaUrl: null, isActive: true };

/** Destinos frecuentes para el botón */
const LINKS = ['/tienda', '/tienda?orden=novedades', '/aretes', '/pulseras', '/collares', '/anillos', '/earcuffs', '/nosotros'];

/** Vista previa del texto tal como se ve en la página de inicio */
const Preview = ({ v }: { v: HeroSlideValues }) => (
  <div className="rounded-lg bg-rm-sand px-5 py-6">
    <p className="text-[0.65rem] tracking-[0.2em] text-muted-foreground uppercase">Vista previa</p>
    <p className="mt-2 font-heading text-2xl leading-tight">
      {v.title || 'Título'} {v.highlight && <span className="block text-rm-gold italic">{v.highlight}</span>}
    </p>
    {v.subtitle && <p className="mt-2 line-clamp-3 text-sm text-muted-foreground">{v.subtitle}</p>}
    <span className="mt-4 inline-flex h-9 items-center rounded-lg bg-rm-navy px-4 text-xs font-semibold tracking-wider text-white uppercase">
      {v.ctaLabel || 'Descubre la colección'}
    </span>
  </div>
);

export const HeroSlideDialog = ({ slide }: { slide?: HeroSlideValues }) => {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<HeroSlideValues>(slide ?? blank);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, start] = useTransition();
  const set = <K extends keyof HeroSlideValues>(key: K, value: HeroSlideValues[K]) => setValues(v => ({ ...v, [key]: value }));

  const onOpenChange = (next: boolean) => {
    setOpen(next);
    if (next) {
      setValues(slide ?? blank);
      setErrors({});
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      const result = await saveHeroSlide(values);
      if (!result.ok) {
        setErrors(result.fieldErrors ?? {});
        return void toast.error(result.error);
      }
      toast.success(slide ? 'Banner actualizado' : 'Banner creado');
      setOpen(false);
      router.refresh();
    });
  };

  return (
    <>
      {slide ? (
        <Button type="button" size="icon-sm" variant="ghost" onClick={() => onOpenChange(true)} aria-label={`Editar banner ${slide.title}`}>
          <Pencil />
        </Button>
      ) : (
        <Button type="button" variant="ink" size="lg" onClick={() => onOpenChange(true)}>
          <Plus /> Nuevo banner
        </Button>
      )}
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl">{slide ? 'Editar banner' : 'Nuevo banner'}</DialogTitle>
            <DialogDescription>Es el mensaje grande que ven tus clientas al entrar a la tienda.</DialogDescription>
          </DialogHeader>
          <form onSubmit={submit} noValidate className="grid gap-5 md:grid-cols-[minmax(0,1fr)_260px]">
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="hs-title">Título</Label>
                  <Input id="hs-title" value={values.title} onChange={e => set('title', e.target.value)} placeholder="Lo que brilla hoy" className="mt-1 bg-white!" />
                  <FieldError message={errors.title} />
                </div>
                <div>
                  <Label htmlFor="hs-highlight">Frase en dorado (opcional)</Label>
                  <Input id="hs-highlight" value={values.highlight} onChange={e => set('highlight', e.target.value)} placeholder="se recuerda siempre" className="mt-1 bg-white!" />
                  <FieldError message={errors.highlight} />
                </div>
              </div>
              <div>
                <Label htmlFor="hs-subtitle">Texto (opcional)</Label>
                <Textarea id="hs-subtitle" rows={3} value={values.subtitle} onChange={e => set('subtitle', e.target.value)} className="mt-1 bg-white" />
                <FieldError message={errors.subtitle} />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="hs-cta">Texto del botón</Label>
                  <Input id="hs-cta" value={values.ctaLabel} onChange={e => set('ctaLabel', e.target.value)} className="mt-1 bg-white!" />
                  <FieldError message={errors.ctaLabel} />
                </div>
                <div>
                  <Label htmlFor="hs-href">El botón lleva a</Label>
                  <Input id="hs-href" list="hs-links" value={values.ctaHref} onChange={e => set('ctaHref', e.target.value)} className="mt-1 bg-white!" />
                  <datalist id="hs-links">
                    {LINKS.map(l => (
                      <option key={l} value={l} />
                    ))}
                  </datalist>
                  <FieldError message={errors.ctaHref} />
                </div>
              </div>
              <ToggleField id="hs-active" label="Activo" checked={values.isActive} onChange={v => set('isActive', v)} />
            </div>
            <div className="space-y-4">
              <Preview v={values} />
              <ImageField
                label="Imagen de respaldo (opcional)"
                folder="portada"
                aspect="aspect-[4/3]"
                value={values.mediaUrl}
                onChange={url => set('mediaUrl', url)}
                hint="Se muestra en celulares que no pueden cargar la animación 3D."
              />
            </div>
            <div className="flex justify-end gap-2 md:col-span-2">
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" variant="ink" disabled={saving}>
                {saving && <Loader2 className="animate-spin" />} {slide ? 'Guardar cambios' : 'Crear banner'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
};

export const HeroSlideRowActions = ({ slide, isFirst, isLast, isShown }: { slide: HeroSlideValues & { id: string }; isFirst: boolean; isLast: boolean; isShown: boolean }) => {
  const router = useRouter();
  const [moving, start] = useTransition();
  const move = (direction: 'up' | 'down' | 'top') =>
    start(async () => {
      const result = await moveHeroSlide(slide.id, direction);
      if (!result.ok) return void toast.error(result.error);
      if (direction === 'top') toast.success('Ahora este banner se muestra en la página de inicio');
      router.refresh();
    });

  return (
    <div className="flex flex-wrap items-center justify-end gap-1">
      {!isShown && (
        <Button type="button" size="sm" variant="outline" disabled={moving} onClick={() => move('top')}>
          <Star /> Mostrar en inicio
        </Button>
      )}
      <Button type="button" size="icon-sm" variant="ghost" disabled={isFirst || moving} onClick={() => move('up')} aria-label="Subir">
        <ArrowUp />
      </Button>
      <Button type="button" size="icon-sm" variant="ghost" disabled={isLast || moving} onClick={() => move('down')} aria-label="Bajar">
        <ArrowDown />
      </Button>
      <HeroSlideDialog slide={slide} />
      <DeleteButton label={`Eliminar banner ${slide.title}`} confirm={`¿Eliminar el banner "${slide.title}"?`} action={() => deleteHeroSlide(slide.id)} success="Banner eliminado" />
    </div>
  );
};
