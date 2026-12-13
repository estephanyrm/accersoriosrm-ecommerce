'use client';

import { ArrowDown, ArrowUp, Plus, Search, X } from 'lucide-react';
import Image from 'next/image';
import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

export type PickerProduct = { id: string; name: string; image: string | null; category: string; active: boolean };

const normalize = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/**
 * Elegir varias piezas del catálogo: buscador con resultados y, arriba, las elegidas en orden
 * (se pueden subir, bajar y quitar). Las que no están publicadas se marcan porque no se muestran en la tienda.
 */
export const ProductPicker = ({
  id,
  options,
  value,
  onChange,
  max,
  exclude,
}: {
  id: string;
  options: PickerProduct[];
  value: string[];
  onChange: (ids: string[]) => void;
  max: number;
  /** Producto que no se puede elegir (p. ej. el mismo que se está editando) */
  exclude?: string;
}) => {
  const [query, setQuery] = useState('');
  const byId = useMemo(() => new Map(options.map(o => [o.id, o])), [options]);
  const selected = value.flatMap(v => byId.get(v) ?? []);
  const full = value.length >= max;

  const results = useMemo(() => {
    const q = normalize(query.trim());
    return options
      .filter(o => o.id !== exclude && !value.includes(o.id))
      .filter(o => !q || normalize(`${o.name} ${o.category}`).includes(q))
      .slice(0, 8);
  }, [options, query, value, exclude]);

  const move = (index: number, dir: -1 | 1) => {
    const next = [...value];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  const thumb = (p: PickerProduct) => (
    <span className="relative size-10 shrink-0 overflow-hidden rounded-md bg-rm-sand">
      {p.image && <Image src={p.image} alt="" fill sizes="40px" className="object-cover" />}
    </span>
  );

  return (
    <div className="space-y-3">
      {selected.length > 0 ? (
        <ol className="divide-y rounded-lg border bg-white">
          {selected.map((p, i) => (
            <li key={p.id} className="flex items-center gap-3 px-3 py-2">
              <span className="w-4 text-center text-xs text-muted-foreground tabular-nums">{i + 1}</span>
              {thumb(p)}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm">{p.name}</span>
                <span className={cn('block text-xs', p.active ? 'text-muted-foreground' : 'text-amber-700')}>
                  {p.category}
                  {!p.active && ' · No publicado: no se mostrará'}
                </span>
              </span>
              <Button type="button" size="icon-sm" variant="ghost" disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Subir ${p.name}`}>
                <ArrowUp />
              </Button>
              <Button type="button" size="icon-sm" variant="ghost" disabled={i === selected.length - 1} onClick={() => move(i, 1)} aria-label={`Bajar ${p.name}`}>
                <ArrowDown />
              </Button>
              <Button type="button" size="icon-sm" variant="ghost" onClick={() => onChange(value.filter(v => v !== p.id))} aria-label={`Quitar ${p.name}`}>
                <X />
              </Button>
            </li>
          ))}
        </ol>
      ) : (
        <p className="rounded-lg border border-dashed bg-white px-3 py-4 text-center text-sm text-muted-foreground">Todavía no has elegido piezas.</p>
      )}

      {full ? (
        <p className="text-xs text-muted-foreground">Máximo {max} piezas. Quita una para agregar otra.</p>
      ) : (
        <div>
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id={id}
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Buscar pieza por nombre o categoría"
              className="h-10 bg-white! pl-9"
            />
          </div>
          <ul className="mt-2 max-h-64 divide-y overflow-y-auto rounded-lg border bg-white">
            {results.map(p => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => {
                    onChange([...value, p.id]);
                    setQuery('');
                  }}
                  className="flex w-full items-center gap-3 px-3 py-2 text-left transition-colors hover:bg-rm-cream"
                >
                  {thumb(p)}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm">{p.name}</span>
                    <span className="block text-xs text-muted-foreground">
                      {p.category}
                      {!p.active && ' · No publicado'}
                    </span>
                  </span>
                  <Plus className="size-4 text-rm-gold" />
                </button>
              </li>
            ))}
            {results.length === 0 && <li className="px-3 py-3 text-sm text-muted-foreground">Sin resultados.</li>}
          </ul>
        </div>
      )}
    </div>
  );
};
