'use client';

import { Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { toast } from '@/lib/toast';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { saveCustomerNotes } from '@/server/actions/admin-customers';
import { ToggleField } from './fields';

export const CustomerNotes = ({ id, notes, acceptsMarketing }: { id: string; notes: string; acceptsMarketing: boolean }) => {
  const router = useRouter();
  const [values, setValues] = useState({ notes, acceptsMarketing });
  const [saving, start] = useTransition();
  const dirty = values.notes !== notes || values.acceptsMarketing !== acceptsMarketing;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      const result = await saveCustomerNotes({ id, ...values });
      if (!result.ok) return void toast.error(result.fieldErrors?.notes ?? result.error);
      toast.success('Ficha actualizada');
      router.refresh();
    });
  };

  return (
    <form onSubmit={submit} className="space-y-3">
      <div>
        <Label htmlFor="cu-notes">Notas internas</Label>
        <Textarea
          id="cu-notes"
          rows={4}
          value={values.notes}
          onChange={e => setValues(v => ({ ...v, notes: e.target.value }))}
          placeholder="Gustos, talla de anillo, fechas especiales… Solo lo ve el equipo."
          className="mt-1 bg-white"
        />
      </div>
      <ToggleField
        id="cu-marketing"
        label="Acepta recibir promociones"
        hint="Márcalo solo si ella lo autorizó (Ley de protección de datos)."
        checked={values.acceptsMarketing}
        onChange={v => setValues(s => ({ ...s, acceptsMarketing: v }))}
      />
      <Button type="submit" variant="ink" disabled={!dirty || saving} className="w-full">
        {saving && <Loader2 className="animate-spin" />} Guardar
      </Button>
    </form>
  );
};
