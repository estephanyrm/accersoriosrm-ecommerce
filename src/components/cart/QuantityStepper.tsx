'use client';

import { Minus, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';

export const QuantityStepper = ({
  value,
  max,
  onChange,
  size = 'md',
  label = 'Cantidad',
}: {
  value: number;
  max: number;
  onChange: (value: number) => void;
  size?: 'sm' | 'md';
  label?: string;
}) => {
  const btn = cn(
    'grid place-items-center transition-colors hover:bg-rm-sand disabled:opacity-40 disabled:hover:bg-transparent',
    size === 'sm' ? 'size-8' : 'size-11',
  );
  return (
    <div className="inline-flex items-center rounded-full border bg-white/60" role="group" aria-label={label}>
      <button type="button" className={cn(btn, 'rounded-l-full')} onClick={() => onChange(value - 1)} disabled={value <= 1} aria-label="Quitar una unidad">
        <Minus className="size-3.5" />
      </button>
      <span className={cn('min-w-8 text-center tabular-nums', size === 'sm' ? 'text-sm' : 'text-base')} aria-live="polite">
        {value}
      </span>
      <button type="button" className={cn(btn, 'rounded-r-full')} onClick={() => onChange(value + 1)} disabled={value >= max} aria-label="Agregar una unidad">
        <Plus className="size-3.5" />
      </button>
    </div>
  );
};
