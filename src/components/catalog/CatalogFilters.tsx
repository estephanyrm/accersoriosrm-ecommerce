'use client';

import { SlidersHorizontal, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { FINISH_LABELS, FINISHES, SORT_OPTIONS, type Finish, type SortOption } from '@/lib/catalog';
import { formatCOP } from '@/lib/format';
import { cn } from '@/lib/utils';

type CategoryLink = { slug: string; name: string };
type Bounds = { min: number; max: number };

const useFilterParams = () => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();

  const update = (changes: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(changes)) {
      if (value === null || value === '') params.delete(key);
      else params.set(key, value);
    }
    const query = params.toString();
    startTransition(() => router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false }));
  };

  return { searchParams, update, pending, pathname };
};

/** Ordenamiento (barra superior) */
export const SortSelect = () => {
  const { searchParams, update } = useFilterParams();
  const value = (searchParams.get('orden') as SortOption | null) ?? 'destacados';

  return (
    <Select
      value={value}
      onValueChange={v => update({ orden: v === 'destacados' || !v ? null : String(v) })}
    >
      <SelectTrigger className="h-11 min-w-44 bg-white/60 sm:min-w-52 lg:h-10" aria-label="Ordenar productos">
        <SelectValue>{(v: SortOption) => SORT_OPTIONS[v]}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        {Object.entries(SORT_OPTIONS).map(([key, label]) => (
          <SelectItem key={key} value={key}>
            {label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
};

const FilterPanel = ({ categories, bounds }: { categories: CategoryLink[]; bounds: Bounds }) => {
  const { searchParams, update, pending, pathname } = useFilterParams();
  const selectedFinishes = (searchParams.get('acabado')?.split(',') ?? []) as Finish[];
  const inStock = searchParams.get('stock') === '1';
  const min = Number(searchParams.get('min') ?? bounds.min);
  const max = Number(searchParams.get('max') ?? bounds.max);
  const [price, setPrice] = useState<[number, number]>([min, max]);
  const hasFilters = ['acabado', 'stock', 'min', 'max'].some(k => searchParams.has(k));

  const toggleFinish = (finish: Finish, checked: boolean) => {
    const next = checked ? [...selectedFinishes, finish] : selectedFinishes.filter(f => f !== finish);
    update({ acabado: next.length ? next.join(',') : null });
  };

  return (
    <div className={cn('flex flex-col gap-8 transition-opacity', pending && 'opacity-60')}>
      <section>
        <h2 className="tagline mb-3 text-xs text-muted-foreground">Categorías</h2>
        <ul className="flex flex-col gap-1.5 text-sm">
          <li>
            <Link
              href="/tienda"
              className={cn('hover:text-rm-gold', pathname === '/tienda' && 'font-semibold text-rm-gold')}
            >
              Todo el catálogo
            </Link>
          </li>
          {categories.map(c => (
            <li key={c.slug}>
              <Link
                href={`/${c.slug}`}
                className={cn('hover:text-rm-gold', pathname === `/${c.slug}` && 'font-semibold text-rm-gold')}
              >
                {c.name}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="tagline mb-3 text-xs text-muted-foreground">Acabado</h2>
        <div className="flex flex-col gap-3">
          {FINISHES.map(finish => (
            <Label key={finish} className="flex cursor-pointer items-center gap-3 font-normal">
              <Checkbox
                checked={selectedFinishes.includes(finish)}
                onCheckedChange={checked => toggleFinish(finish, checked)}
              />
              {FINISH_LABELS[finish]}
            </Label>
          ))}
        </div>
      </section>

      {bounds.max > bounds.min && (
        <section>
          <h2 className="tagline mb-4 text-xs text-muted-foreground">Precio</h2>
          <Slider
            min={bounds.min}
            max={bounds.max}
            step={1000}
            value={price}
            onValueChange={v => setPrice(v as [number, number])}
            onValueCommitted={v => {
              const [lo, hi] = v as [number, number];
              update({ min: lo > bounds.min ? String(lo) : null, max: hi < bounds.max ? String(hi) : null });
            }}
            aria-label="Rango de precio"
          />
          <p className="mt-3 flex justify-between text-sm text-muted-foreground">
            <span>{formatCOP(price[0])}</span>
            <span>{formatCOP(price[1])}</span>
          </p>
        </section>
      )}

      <section>
        <Label className="flex cursor-pointer items-center justify-between gap-3 font-normal">
          Solo disponibles
          <Switch checked={inStock} onCheckedChange={checked => update({ stock: checked ? '1' : null })} />
        </Label>
      </section>

      {hasFilters && (
        <Button
          variant="outline"
          onClick={() => {
            setPrice([bounds.min, bounds.max]);
            update({ acabado: null, stock: null, min: null, max: null });
          }}
        >
          <X /> Limpiar filtros
        </Button>
      )}
    </div>
  );
};

export const CatalogFilters = (props: { categories: CategoryLink[]; bounds: Bounds }) => (
  <aside aria-label="Filtros" className="hidden w-56 shrink-0 lg:block">
    <div className="sticky top-28">
      <FilterPanel {...props} />
    </div>
  </aside>
);

export const MobileFilters = (props: { categories: CategoryLink[]; bounds: Bounds }) => (
  <Sheet>
    <SheetTrigger
      render={
        <Button variant="outline" className="h-11 lg:hidden">
          <SlidersHorizontal /> Filtrar
        </Button>
      }
    />
    <SheetContent side="left" className="w-[85%] overflow-y-auto bg-rm-cream">
      <SheetHeader>
        <SheetTitle className="font-heading text-xl">Filtrar</SheetTitle>
      </SheetHeader>
      <div className="px-4 pb-8">
        <FilterPanel {...props} />
      </div>
    </SheetContent>
  </Sheet>
);
