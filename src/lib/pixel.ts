/**
 * Pixel de Meta (anuncios de Instagram y Facebook).
 * Solo funciona si existe NEXT_PUBLIC_META_PIXEL_ID y la clienta aceptó la medición.
 * Nunca se envían nombres, correos, teléfonos ni direcciones.
 */
const rawId = (process.env.NEXT_PUBLIC_META_PIXEL_ID ?? '').trim();
/** Vacío = pixel apagado (sin ID, o con un ID que no es solo números) */
export const PIXEL_ID = /^\d{8,20}$/.test(rawId) ? rawId : '';

export type Consent = 'granted' | 'denied';
const CONSENT_KEY = 'rm-ads-consent';
const listeners = new Set<() => void>();
/** Respaldo cuando el navegador no deja usar localStorage */
let memory: Consent | null = null;

export const readConsent = (): Consent | null => {
  try {
    const saved = localStorage.getItem(CONSENT_KEY);
    return saved === 'granted' || saved === 'denied' ? saved : memory;
  } catch {
    return memory;
  }
};

export const saveConsent = (value: Consent | null) => {
  memory = value;
  try {
    if (value) localStorage.setItem(CONSENT_KEY, value);
    else localStorage.removeItem(CONSENT_KEY);
  } catch {
    // Sin almacenamiento: la decisión dura hasta cerrar la página
  }
  listeners.forEach(notify => notify());
};

export const subscribeConsent = (notify: () => void) => {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
};

/**
 * Páginas que no se miden: su dirección puede llevar claves privadas (pedido, restablecer contraseña)
 * o son de la cuenta de la clienta. El pixel envía la dirección de la página en cada evento.
 */
const PRIVATE_PATHS = /^\/(pedido|restablecer|recuperar|cuenta|ingresar|registro|admin)(\/|$)/;

type Fbq = {
  (...args: unknown[]): void;
  callMethod?: (...args: unknown[]) => void;
  queue: unknown[];
  push: unknown;
  loaded: boolean;
  version: string;
  disablePushState?: boolean;
};

declare global {
  interface Window {
    fbq?: Fbq;
    _fbq?: Fbq;
  }
}

/** Carga el código de Meta una sola vez, sin eventos automáticos: solo sale lo que enviamos aquí */
const loadPixel = (): Fbq => {
  if (window.fbq) return window.fbq;
  const fbq = ((...args: unknown[]) => {
    if (fbq.callMethod) fbq.callMethod(...args);
    else fbq.queue.push(args);
  }) as Fbq;
  fbq.queue = [];
  fbq.push = fbq;
  fbq.loaded = true;
  fbq.version = '2.0';
  // Sin visitas automáticas al cambiar de página: podrían incluir la dirección privada del pedido
  fbq.disablePushState = true;
  window.fbq = fbq;
  window._fbq = fbq;
  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://connect.facebook.net/en_US/fbevents.js';
  document.head.appendChild(script);
  fbq('set', 'autoConfig', false, PIXEL_ID);
  fbq('init', PIXEL_ID);
  return fbq;
};

type PixelItem = { productId: string; quantity: number; price: number };

const itemParams = (items: PixelItem[]) => ({
  content_type: 'product',
  content_ids: items.map(i => i.productId),
  contents: items.map(i => ({ id: i.productId, quantity: i.quantity, item_price: i.price })),
  currency: 'COP',
});

const track = (event: string, params?: Record<string, unknown>) => {
  if (!PIXEL_ID || typeof window === 'undefined') return;
  if (readConsent() !== 'granted' || PRIVATE_PATHS.test(window.location.pathname)) return;
  try {
    const fbq = loadPixel();
    if (params) fbq('track', event, params);
    else fbq('track', event);
  } catch (error) {
    // La medición nunca debe impedir una compra
    console.warn('[pixel]', error);
  }
};

export const trackPageView = () => track('PageView');

export const trackViewContent = (product: { id: string; name: string; price: number }) =>
  track('ViewContent', {
    ...itemParams([{ productId: product.id, quantity: 1, price: product.price }]),
    content_name: product.name,
    value: product.price,
  });

export const trackAddToCart = (item: PixelItem & { name: string }) =>
  track('AddToCart', { ...itemParams([item]), content_name: item.name, value: item.price * item.quantity });

const totalUnits = (items: PixelItem[]) => items.reduce((sum, i) => sum + i.quantity, 0);

export const trackInitiateCheckout = (items: PixelItem[], value: number) =>
  track('InitiateCheckout', { ...itemParams(items), num_items: totalUnits(items), value });

export const trackPurchase = (items: PixelItem[], value: number) =>
  track('Purchase', { ...itemParams(items), num_items: totalUnits(items), value });
