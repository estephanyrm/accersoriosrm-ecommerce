'use client';

import { Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { toast } from '@/lib/toast';
import { Button } from '@/components/ui/button';
import { saveDefaultMargin } from '@/server/actions/admin-finance';

/** % de ganancia del negocio: estima el costo de lo vendido cuando una pieza no tiene costo registrado */
export const MarginSetting = ({ value }: { value: number }) => {
  const router = useRouter();
  const [margin, setMargin] = useState(String(value));
  const [pending, start] = useTransition();
  const n = Number(margin);
  const example = 50_000;

  const save = () =>
    start(async () => {
      const result = await saveDefaultMargin(margin);
      if (!result.ok) return void toast.error(result.error);
      toast.success('Porcentaje de ganancia guardado');
      router.refresh();
    });

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <label htmlFor="margin" className="text-sm font-medium">
          Mi % de ganancia
        </label>
        <div className="flex items-center rounded-lg border bg-white pr-2 text-sm focus-within:ring-3 focus-within:ring-ring/40">
          <input
            id="margin"
            inputMode="numeric"
            value={margin}
            onChange={e => setMargin(e.target.value.replace(/\D/g, '').slice(0, 2))}
            onKeyDown={e => e.key === 'Enter' && save()}
            className="h-9 w-12 rounded-l-lg bg-transparent px-2 text-right tabular-nums outline-none"
          />
          %
        </div>
        <Button type="button" size="lg" variant="outline" onClick={save} disabled={pending || n === value || n < 1 || n > 95}>
          {pending && <Loader2 className="animate-spin" />} Guardar
        </Button>
      </div>
      {n >= 1 && n <= 95 && (
        <p className="text-xs text-muted-foreground">
          Ejemplo: en una pieza de {example.toLocaleString('es-CO')} pesos ganas {Math.round((example * n) / 100).toLocaleString('es-CO')} y la mercancía te costó{' '}
          {Math.round((example * (100 - n)) / 100).toLocaleString('es-CO')}.
        </p>
      )}
    </div>
  );
};
