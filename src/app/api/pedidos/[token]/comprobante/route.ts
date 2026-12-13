import { OrderStatus } from '@/generated/prisma/client';
import { db } from '@/server/db';
import { rateLimit } from '@/server/rate-limit';
import { MAX_RECEIPT_BYTES, RECEIPT_TYPES, uploadErrorMessage, uploadFile } from '@/server/uploads';

/** El cliente sube el comprobante de transferencia / Nequi / Daviplata (PRD §3.4) */
export async function POST(request: Request, { params }: RouteContext<'/api/pedidos/[token]/comprobante'>) {
  const { token } = await params;
  if (!(await rateLimit(`receipt:${token}`, 5, 60 * 60_000)))
    return Response.json({ error: 'Demasiados intentos. Escríbenos por WhatsApp.' }, { status: 429 });

  const order = await db.order.findUnique({ where: { accessToken: token }, select: { id: true, status: true } });
  if (!order) return Response.json({ error: 'Pedido no encontrado' }, { status: 404 });
  if (order.status !== OrderStatus.PENDING_PAYMENT)
    return Response.json({ error: 'Este pedido ya no está pendiente de pago' }, { status: 409 });

  const form = await request.formData().catch(() => null);
  const file = form?.get('file');
  if (!(file instanceof File)) return Response.json({ error: 'Adjunta el comprobante' }, { status: 400 });
  if (!RECEIPT_TYPES.includes(file.type as (typeof RECEIPT_TYPES)[number]))
    return Response.json({ error: 'Formato no permitido. Usa JPG, PNG, WEBP o PDF.' }, { status: 415 });
  if (file.size > MAX_RECEIPT_BYTES) return Response.json({ error: 'El archivo supera 4 MB' }, { status: 413 });

  try {
    const { url } = await uploadFile(file, 'comprobantes');
    await db.$transaction([
      db.order.update({ where: { id: order.id }, data: { paymentProofUrl: url } }),
      db.orderStatusHistory.create({
        data: { orderId: order.id, status: OrderStatus.PENDING_PAYMENT, note: 'El cliente subió el comprobante de pago' },
      }),
    ]);
    return Response.json({ ok: true });
  } catch (error) {
    console.error('[receipt]', error);
    return Response.json({ error: uploadErrorMessage(error, 'No pudimos subir el archivo. Inténtalo de nuevo.') }, { status: 500 });
  }
}
