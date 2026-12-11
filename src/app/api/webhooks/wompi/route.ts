import { PaymentStatus } from '@/generated/prisma/client';
import { sendPaymentConfirmed } from '@/server/email';
import { applyGatewayResult, getOrderByToken } from '@/server/orders';
import { verifyEvent, type WompiEvent } from '@/server/payments/wompi';

/** Eventos de Wompi (transaction.updated). Configurar en el panel: https://<dominio>/api/webhooks/wompi */
export async function POST(request: Request) {
  let event: WompiEvent;
  try {
    event = (await request.json()) as WompiEvent;
  } catch {
    return Response.json({ error: 'invalid json' }, { status: 400 });
  }
  if (!verifyEvent(event)) return Response.json({ error: 'invalid signature' }, { status: 401 });
  if (event.event !== 'transaction.updated') return Response.json({ ok: true, ignored: event.event });

  const tx = event.data.transaction;
  if (!(tx.status in PaymentStatus)) return Response.json({ ok: true, ignored: tx.status });

  const result = await applyGatewayResult({
    reference: tx.reference,
    transactionId: tx.id,
    status: tx.status as PaymentStatus,
    amount: Math.round(tx.amount_in_cents / 100),
    raw: event,
  });

  if (result.ok && result.changed) {
    const order = await getOrderByToken(result.order.accessToken);
    if (order) await sendPaymentConfirmed(order);
  }
  // Siempre 200 cuando la firma es válida, para que Wompi no reintente eventos ya procesados
  return Response.json({ ok: true });
}
