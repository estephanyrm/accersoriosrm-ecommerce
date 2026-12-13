'use client';

import { Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { confirmDialog, toast } from '@/lib/toast';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { OrderStatus } from '@/generated/prisma/enums';
import { ORDER_STATUS, ORDER_TRANSITIONS } from '@/lib/labels';
import { updateInternalNote, updateOrderStatus } from '@/server/actions/admin-orders';

const ACTION_LABEL: Partial<Record<OrderStatus, string>> = {
  PAID: 'Confirmar pago',
  PREPARING: 'Pasar a preparación',
  SHIPPED: 'Marcar como enviado',
  DELIVERED: 'Marcar como entregado',
  CANCELLED: 'Cancelar pedido',
};

const CARRIERS = ['Servientrega', 'Interrapidísimo', 'Coordinadora', 'Envía', 'TCC', 'Deprisa', 'Mensajero propio'];

export const OrderActions = ({
  orderId,
  status,
  hasProof,
  internalNote,
}: {
  orderId: string;
  status: OrderStatus;
  hasProof: boolean;
  internalNote: string | null;
}) => {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [target, setTarget] = useState<OrderStatus | null>(null);
  const [carrier, setCarrier] = useState('');
  const [tracking, setTracking] = useState('');
  const [note, setNote] = useState('');
  const [notify, setNotify] = useState(true);
  const [internal, setInternal] = useState(internalNote ?? '');
  const options = ORDER_TRANSITIONS[status];

  const submit = () =>
    start(async () => {
      if (!target) return;
      if (target === 'CANCELLED' && !(await confirmDialog('¿Cancelar el pedido? El inventario reservado volverá a la bodega.'))) return;
      const result = await updateOrderStatus({
        orderId,
        status: target,
        note: note || undefined,
        carrier: carrier || undefined,
        trackingNumber: tracking || undefined,
        notifyCustomer: notify,
      });
      if (!result.ok) return void toast.error(result.error);
      toast.success(`Pedido actualizado: ${ORDER_STATUS[target].label}`);
      setTarget(null);
      setNote('');
      router.refresh();
    });

  return (
    <div className="space-y-5">
      {options.length === 0 ? (
        <p className="text-sm text-muted-foreground">Este pedido ya está cerrado.</p>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {options.map(s => (
              <Button
                key={s}
                type="button"
                variant={target === s ? 'ink' : s === 'CANCELLED' ? 'outline' : 'default'}
                className={s === 'CANCELLED' && target !== s ? 'text-destructive' : undefined}
                onClick={() => setTarget(target === s ? null : s)}
              >
                {ACTION_LABEL[s]}
              </Button>
            ))}
          </div>
          {target === 'PAID' && !hasProof && (
            <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
              El cliente no ha subido comprobante. Confirma solo si verificaste el dinero en la cuenta.
            </p>
          )}
          {target && (
            <div className="space-y-3 rounded-lg border bg-rm-cream/50 p-4">
              {target === 'SHIPPED' && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="carrier">Transportadora</Label>
                    <Input id="carrier" list="carriers" value={carrier} onChange={e => setCarrier(e.target.value)} className="mt-1 bg-white!" />
                    <datalist id="carriers">
                      {CARRIERS.map(c => (
                        <option key={c} value={c} />
                      ))}
                    </datalist>
                  </div>
                  <div>
                    <Label htmlFor="tracking">Número de guía</Label>
                    <Input id="tracking" value={tracking} onChange={e => setTracking(e.target.value)} className="mt-1 bg-white!" />
                  </div>
                </div>
              )}
              <div>
                <Label htmlFor="status-note">Nota para el historial (opcional)</Label>
                <Input id="status-note" value={note} onChange={e => setNote(e.target.value)} className="mt-1 bg-white!" />
              </div>
              {['PAID', 'SHIPPED', 'CANCELLED'].includes(target) && (
                <label className="flex items-center gap-2 text-sm">
                  <Checkbox checked={notify} onCheckedChange={c => setNotify(Boolean(c))} className="bg-white" /> Notificar al cliente por correo
                </label>
              )}
              <Button type="button" onClick={submit} disabled={pending} variant={target === 'CANCELLED' ? 'destructive' : 'ink'}>
                {pending && <Loader2 className="animate-spin" />} Confirmar: {ORDER_STATUS[target].label}
              </Button>
            </div>
          )}
        </div>
      )}

      <div className="border-t pt-4">
        <Label htmlFor="internal">Nota interna (solo equipo)</Label>
        <Textarea id="internal" rows={3} value={internal} onChange={e => setInternal(e.target.value)} className="mt-1 bg-white!" />
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="mt-2"
          disabled={pending || internal === (internalNote ?? '')}
          onClick={() =>
            start(async () => {
              const r = await updateInternalNote(orderId, internal);
              if (r.ok) toast.success('Nota guardada');
              else toast.error(r.error);
              router.refresh();
            })
          }
        >
          Guardar nota
        </Button>
      </div>
    </div>
  );
};
