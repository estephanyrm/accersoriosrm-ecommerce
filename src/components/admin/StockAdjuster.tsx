'use client';

import { Check, Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { toast } from '@/lib/toast';
import { Button } from '@/components/ui/button';
import { adjustStock } from '@/server/actions/admin-products';

/** Entrada de mercancía o ajuste rápido de una variante */
export const StockAdjuster = ({ variantId, label }: { variantId: string; label: string }) => {
  const router = useRouter();
  const [qty, setQty] = useState('');
  const [reason, setReason] = useState<'RESTOCK' | 'MANUAL_ADJUSTMENT' | 'RETURN'>('RESTOCK');
  const [pending, start] = useTransition();

  const submit = () =>
    start(async () => {
      const quantity = Number(qty);
      if (!Number.isInteger(quantity) || quantity === 0) return void toast.error('Escribe una cantidad entera (negativa para descontar)');
      const result = await adjustStock({ variantId, quantity, reason });
      if (!result.ok) return void toast.error(result.error);
      toast.success(`${label}: stock ${result.stock}`);
      setQty('');
      router.refresh();
    });

  return (
    <div className="flex items-center justify-end gap-1.5">
      <select
        value={reason}
        onChange={e => setReason(e.target.value as typeof reason)}
        aria-label={`Motivo del ajuste de ${label}`}
        className="h-8 rounded-md border bg-white px-1.5 text-xs"
      >
        <option value="RESTOCK">Entrada</option>
        <option value="MANUAL_ADJUSTMENT">Ajuste</option>
        <option value="RETURN">Devolución</option>
      </select>
      <input
        value={qty}
        onChange={e => setQty(e.target.value.replace(/[^\d-]/g, ''))}
        onKeyDown={e => e.key === 'Enter' && submit()}
        inputMode="numeric"
        placeholder="+/−"
        aria-label={`Cantidad para ${label}`}
        className="h-8 w-16 rounded-md border bg-white px-2 text-right text-sm"
      />
      <Button type="button" size="icon-sm" variant="outline" onClick={submit} disabled={pending || !qty} aria-label="Aplicar ajuste">
        {pending ? <Loader2 className="animate-spin" /> : <Check />}
      </Button>
    </div>
  );
};
