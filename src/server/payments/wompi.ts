import 'server-only';
import { createHash, timingSafeEqual } from 'node:crypto';
import { absoluteUrl } from '@/lib/site';
import { env } from '../env';

/** Integración Wompi Colombia (Web Checkout + eventos). Docs: https://docs.wompi.co/docs/colombia */
const CHECKOUT_URL = 'https://checkout.wompi.co/p/';

const isSandbox = () => env.WOMPI_PUBLIC_KEY?.startsWith('pub_test_') ?? true;
const apiBase = () => (isSandbox() ? 'https://sandbox.wompi.co/v1' : 'https://production.wompi.co/v1');

const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');

/** Firma de integridad: SHA256(referencia + montoEnCentavos + moneda + secretoIntegridad) */
export const integritySignature = (reference: string, amountInCents: number, currency = 'COP') => {
  if (!env.WOMPI_INTEGRITY_SECRET) throw new Error('WOMPI_INTEGRITY_SECRET no configurado');
  return sha256(`${reference}${amountInCents}${currency}${env.WOMPI_INTEGRITY_SECRET}`);
};

export function buildCheckoutUrl(params: {
  reference: string;
  amount: number;
  redirectPath: string;
  customer: { email: string; fullName: string; phone: string; documentId?: string | null };
  shipping: { line1: string; line2?: string | null; city: string; department: string; phone: string; name: string };
}) {
  if (!env.WOMPI_PUBLIC_KEY) throw new Error('WOMPI_PUBLIC_KEY no configurado');
  const amountInCents = params.amount * 100;
  const phone = params.customer.phone.replace(/^\+?57/, '');
  const query = new URLSearchParams({
    'public-key': env.WOMPI_PUBLIC_KEY,
    currency: 'COP',
    'amount-in-cents': String(amountInCents),
    reference: params.reference,
    'signature:integrity': integritySignature(params.reference, amountInCents),
    'redirect-url': absoluteUrl(params.redirectPath),
    'customer-data:email': params.customer.email,
    'customer-data:full-name': params.customer.fullName,
    'customer-data:phone-number': phone,
    'customer-data:phone-number-prefix': '+57',
    'shipping-address:address-line-1': params.shipping.line1,
    'shipping-address:country': 'CO',
    'shipping-address:city': params.shipping.city,
    'shipping-address:region': params.shipping.department,
    'shipping-address:phone-number': params.shipping.phone.replace(/^\+?57/, ''),
    'shipping-address:name': params.shipping.name,
  });
  if (params.shipping.line2) query.set('shipping-address:address-line-2', params.shipping.line2);
  if (params.customer.documentId) {
    query.set('customer-data:legal-id', params.customer.documentId);
    query.set('customer-data:legal-id-type', 'CC');
  }
  return `${CHECKOUT_URL}?${query}`;
}

export type WompiTransaction = {
  id: string;
  reference: string;
  amount_in_cents: number;
  currency: string;
  status: 'PENDING' | 'APPROVED' | 'DECLINED' | 'VOIDED' | 'ERROR';
  payment_method_type?: string;
  customer_email?: string;
};

export type WompiEvent = {
  event: string;
  data: { transaction: WompiTransaction };
  environment: 'prod' | 'test';
  signature: { properties: string[]; checksum: string };
  timestamp: number;
  sent_at: string;
};

/** Verifica el checksum de un evento: SHA256(valores de signature.properties + timestamp + secretoEventos) */
export function verifyEvent(event: WompiEvent) {
  if (!env.WOMPI_EVENTS_SECRET || !event?.signature?.properties || !event.signature.checksum) return false;
  const values = event.signature.properties.map(path =>
    path.split('.').reduce<unknown>((obj, key) => (obj as Record<string, unknown> | undefined)?.[key], event.data),
  );
  if (values.some(v => v === undefined || v === null)) return false;
  const expected = sha256(`${values.join('')}${event.timestamp}${env.WOMPI_EVENTS_SECRET}`);
  const received = event.signature.checksum.toLowerCase();
  return expected.length === received.length && timingSafeEqual(Buffer.from(expected), Buffer.from(received));
}

/** Consulta una transacción con la llave privada (respaldo si el webhook aún no llega) */
export async function fetchTransaction(id: string): Promise<WompiTransaction | null> {
  if (!env.WOMPI_PRIVATE_KEY) return null;
  try {
    const res = await fetch(`${apiBase()}/transactions/${encodeURIComponent(id)}`, {
      headers: { Authorization: `Bearer ${env.WOMPI_PRIVATE_KEY}` },
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const body = (await res.json()) as { data?: WompiTransaction };
    return body.data ?? null;
  } catch (error) {
    console.error('[wompi] fetchTransaction', error);
    return null;
  }
}
