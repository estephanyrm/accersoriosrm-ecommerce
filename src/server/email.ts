import 'server-only';
import { Resend } from 'resend';
import { STORE } from '@/config/store';
import { formatCOP } from '@/lib/format';
import { absoluteUrl } from '@/lib/site';
import { env } from './env';
import { orderLabel, type OrderWithDetails } from './orders';

const resend = env.RESEND_API_KEY ? new Resend(env.RESEND_API_KEY) : null;

const escape = (s: string) => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

async function send(to: string, subject: string, html: string, devLink?: string) {
  if (!resend) {
    console.info(`[email] (sin RESEND_API_KEY) → ${to}: ${subject}`);
    // Solo en desarrollo: muestra el enlace para poder probar el flujo sin correo real
    if (devLink && env.NODE_ENV !== 'production') console.info(`[email] enlace: ${devLink}`);
    return;
  }
  const { error } = await resend.emails.send({ from: env.EMAIL_FROM, to, subject, html });
  if (error) console.error('[email]', error);
}

const layout = (title: string, body: string) => `<!doctype html><html lang="es"><body style="margin:0;background:#F8F4EC;font-family:Arial,sans-serif;color:#0D1117">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fff;border-radius:12px;overflow:hidden">
<tr><td style="background:#0D1117;padding:24px;text-align:center;color:#C59B5F;font-family:Georgia,serif;font-size:24px">${STORE.name}</td></tr>
<tr><td style="padding:32px"><h1 style="font-family:Georgia,serif;font-weight:normal;font-size:24px;margin:0 0 16px">${title}</h1>${body}</td></tr>
<tr><td style="padding:16px 32px;background:#EAE1D3;font-size:12px;color:#555;text-align:center">${STORE.name} · ${STORE.city}</td></tr>
</table></td></tr></table></body></html>`;

const itemsTable = (order: OrderWithDetails) => `<table width="100%" cellpadding="6" cellspacing="0" style="border-collapse:collapse;font-size:14px;margin:16px 0">
${order.items
  .map(
    i => `<tr style="border-bottom:1px solid #eee"><td>${escape(i.productName)}${i.variantName ? `<br><span style="color:#777;font-size:12px">${escape(i.variantName)}</span>` : ''}</td><td align="center">×${i.quantity}</td><td align="right">${formatCOP(i.total)}</td></tr>`,
  )
  .join('')}
<tr><td colspan="2">Subtotal</td><td align="right">${formatCOP(order.subtotal)}</td></tr>
${order.discount ? `<tr><td colspan="2">Descuento ${order.couponCode ? `(${escape(order.couponCode)})` : ''}</td><td align="right">−${formatCOP(order.discount)}</td></tr>` : ''}
<tr><td colspan="2">Envío</td><td align="right">${order.shippingCost ? formatCOP(order.shippingCost) : 'Gratis'}</td></tr>
<tr><td colspan="2"><strong>Total</strong></td><td align="right"><strong>${formatCOP(order.total)}</strong></td></tr></table>`;

const button = (href: string, label: string) =>
  `<p style="text-align:center;margin:24px 0"><a href="${href}" style="background:#B88B4A;color:#fff;text-decoration:none;padding:12px 24px;border-radius:6px;display:inline-block">${label}</a></p>`;

export async function sendOrderReceived(order: OrderWithDetails) {
  const email = order.customer.email;
  if (!email) return;
  const url = absoluteUrl(`/pedido/${order.accessToken}`);
  await send(
    email,
    `Recibimos tu pedido ${orderLabel(order.number)}`,
    layout(
      `¡Gracias por tu compra, ${escape(order.customer.fullName?.split(' ')[0] ?? '')}!`,
      `<p>Recibimos tu pedido <strong>${orderLabel(order.number)}</strong>. Te avisaremos cuando confirmemos el pago y cuando lo despachemos.</p>${itemsTable(order)}${button(url, 'Ver mi pedido')}`,
    ),
  );
  if (env.STORE_NOTIFICATIONS_EMAIL)
    await send(env.STORE_NOTIFICATIONS_EMAIL, `Nuevo pedido ${orderLabel(order.number)} · ${formatCOP(order.total)}`, layout('Nuevo pedido', itemsTable(order)));
}

export async function sendPaymentConfirmed(order: OrderWithDetails) {
  const email = order.customer.email;
  if (!email) return;
  await send(
    email,
    `Pago confirmado · ${orderLabel(order.number)}`,
    layout(
      'Tu pago fue confirmado',
      `<p>Ya estamos preparando tu pedido <strong>${orderLabel(order.number)}</strong> con mucho cariño. Te enviaremos el número de guía cuando lo despachemos.</p>${itemsTable(order)}${button(absoluteUrl(`/pedido/${order.accessToken}`), 'Seguir mi pedido')}`,
    ),
  );
}

export async function sendVerificationEmail(user: { email: string; name: string }, url: string) {
  await send(
    user.email,
    'Confirma tu correo · Accesorios RM',
    layout(
      `Hola, ${escape(user.name.split(' ')[0] ?? '')}`,
      `<p>Confirma tu correo para activar tu cuenta y ver tus pedidos.</p>${button(url, 'Confirmar mi correo')}<p style="font-size:12px;color:#777">Si no creaste esta cuenta, ignora este mensaje.</p>`,
    ),
    url,
  );
}

export async function sendPasswordResetEmail(user: { email: string; name: string }, url: string) {
  await send(
    user.email,
    'Restablece tu contraseña · Accesorios RM',
    layout(
      'Restablece tu contraseña',
      `<p>Recibimos una solicitud para cambiar tu contraseña. El enlace vence en 1 hora.</p>${button(url, 'Crear nueva contraseña')}<p style="font-size:12px;color:#777">Si no la solicitaste, ignora este mensaje: tu contraseña sigue igual.</p>`,
    ),
    url,
  );
}

export async function sendOrderShipped(order: OrderWithDetails) {
  const email = order.customer.email;
  if (!email) return;
  await send(
    email,
    `Tu pedido ${orderLabel(order.number)} va en camino`,
    layout(
      'Tu pedido va en camino',
      `<p>Despachamos tu pedido <strong>${orderLabel(order.number)}</strong>.</p>
<p style="background:#F8F4EC;padding:16px;border-radius:8px">Transportadora: <strong>${escape(order.carrier ?? '')}</strong><br>Número de guía: <strong>${escape(order.trackingNumber ?? '')}</strong></p>${button(absoluteUrl(`/pedido/${order.accessToken}`), 'Ver mi pedido')}`,
    ),
  );
}

export async function sendOrderCancelled(order: OrderWithDetails) {
  const email = order.customer.email;
  if (!email) return;
  await send(
    email,
    `Pedido ${orderLabel(order.number)} cancelado`,
    layout(
      'Tu pedido fue cancelado',
      `<p>Cancelamos el pedido <strong>${orderLabel(order.number)}</strong>. Si ya habías pagado, nos comunicaremos contigo para el reembolso. ¿Dudas? Escríbenos por WhatsApp.</p>`,
    ),
  );
}
