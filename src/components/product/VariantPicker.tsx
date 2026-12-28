'use client';

import { cn } from '@/lib/utils';

export type VariantOption = {
  id: string;
  name: string;
  price: number;
  stock: number;
  /** Foto que se muestra en la galería al elegir esta opción */
  imageUrl?: string | null;
};

/** Evento con el que la ficha le pide a la galería mostrar la foto de la variante elegida */
export const VARIANT_IMAGE_EVENT = 'rm:variant-image';
export type VariantImageDetail = { slug: string; url: string };

export const VariantPicker = ({
  variants,
  selectedId,
  onSelect,
}: {
  variants: VariantOption[];
  selectedId: string;
  onSelect: (id: string) => void;
}) => {
  if (variants.length <= 1) return null;

  return (
    <fieldset>
      <legend className="tagline mb-3 text-xs text-muted-foreground">Elige una opción</legend>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Opciones">
        {variants.map(v => {
          const soldOut = v.stock <= 0;
          const selected = v.id === selectedId;
          return (
            <button
              key={v.id}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onSelect(v.id)}
              className={cn(
                'min-w-16 rounded-full border px-4 py-2 text-sm transition-all duration-300 ease-elegant',
                selected ? 'border-rm-navy bg-rm-navy text-white' : 'bg-white/60 hover:border-rm-navy',
                soldOut && 'text-muted-foreground line-through decoration-1',
              )}
            >
              {v.name}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
};

export const StockStatus = ({ stock }: { stock: number }) => {
  if (stock <= 0)
    return <p className="text-sm font-medium text-destructive">Agotado</p>;
  if (stock <= 3)
    return (
      <p className="flex items-center gap-2 text-sm font-medium text-rm-gold">
        <span className="size-2 animate-pulse rounded-full bg-rm-gold" />
        ¡Últimas {stock} unidades!
      </p>
    );
  return (
    <p className="flex items-center gap-2 text-sm text-success">
      <span className="size-2 rounded-full bg-success" />
      Disponible
    </p>
  );
};
