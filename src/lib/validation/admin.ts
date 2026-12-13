import { z } from 'zod';
import { isYMD } from '@/lib/dates';

// Mensajes de validación en español
z.config(z.locales.es());

const int = (label: string, max = 100_000_000) =>
  z.coerce.number<string | number>().int(`${label}: solo números enteros`).min(0, `${label} no puede ser negativo`).max(max, `${label} es demasiado alto`);
const optionalText = (max: number) => z.string().trim().max(max, `Máximo ${max} caracteres`).optional().nullable().transform(v => v || null);
const optionalInt = (label: string, max?: number) =>
  z
    .union([z.literal(''), z.null(), z.undefined(), int(label, max)])
    .transform(v => (v === '' || v == null ? null : v));
const imageUrl = z
  .string()
  .trim()
  .max(500)
  .optional()
  .nullable()
  .transform(v => v || null)
  .refine(v => !v || v.startsWith('/') || /^https:\/\//.test(v), 'URL inválida');
/** Rutas internas ("/tienda") o enlaces https */
const link = z
  .string()
  .trim()
  .max(300)
  .optional()
  .nullable()
  .transform(v => v || null)
  .refine(v => !v || (v.startsWith('/') && !v.startsWith('//')) || /^https:\/\//.test(v), 'Usa una ruta de la tienda (/tienda) o un enlace https://');

// ── Categorías ─────────────────────────────────────────────────────────

export const categorySchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2, 'Escribe el nombre').max(60),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2, 'Escribe la dirección')
    .max(60)
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Solo minúsculas, números y guiones'),
  description: optionalText(500),
  image: imageUrl,
  seoTitle: optionalText(70),
  seoDescription: optionalText(160),
  isActive: z.boolean().default(true),
});
export type CategoryInput = z.input<typeof categorySchema>;

/** Direcciones que ya usa la tienda y no pueden ser categorías */
export const RESERVED_SLUGS = ['tienda', 'producto', 'carrito', 'checkout', 'pedido', 'cuenta', 'admin', 'api', 'ingresar', 'registro', 'recuperar', 'restablecer', 'nosotros', 'legal', 'buscar', 'sitemap.xml', 'robots.txt'];

// ── Cupones ────────────────────────────────────────────────────────────

export const COUPON_TYPES = ['PERCENTAGE', 'FIXED_AMOUNT', 'FREE_SHIPPING'] as const;

export const couponSchema = z
  .object({
    id: z.string().optional(),
    code: z
      .string()
      .trim()
      .toUpperCase()
      .min(3, 'Mínimo 3 caracteres')
      .max(30)
      .regex(/^[A-Z0-9_-]+$/, 'Solo letras sin tilde, números, guion o guion bajo'),
    description: optionalText(200),
    type: z.enum(COUPON_TYPES, 'Elige el tipo de descuento'),
    value: int('Valor'),
    minSubtotal: int('Compra mínima').default(0),
    startsAt: z.string().optional().nullable().transform(v => v || null).refine(v => !v || isYMD(v), 'Fecha inválida'),
    endsAt: z.string().optional().nullable().transform(v => v || null).refine(v => !v || isYMD(v), 'Fecha inválida'),
    usageLimit: optionalInt('Límite de usos', 1_000_000),
    firstOrderOnly: z.boolean().default(false),
    isActive: z.boolean().default(true),
  })
  .superRefine((c, ctx) => {
    if (c.type === 'PERCENTAGE' && (c.value < 1 || c.value > 90)) ctx.addIssue({ code: 'custom', path: ['value'], message: 'Entre 1 y 90 %' });
    if (c.type === 'FIXED_AMOUNT' && c.value < 1000) ctx.addIssue({ code: 'custom', path: ['value'], message: 'Mínimo $ 1.000' });
    if (c.startsAt && c.endsAt && c.endsAt < c.startsAt) ctx.addIssue({ code: 'custom', path: ['endsAt'], message: 'Debe ser después del inicio' });
    if (c.usageLimit === 0) ctx.addIssue({ code: 'custom', path: ['usageLimit'], message: 'Déjalo vacío para usos ilimitados' });
  });
export type CouponInput = z.input<typeof couponSchema>;

// ── Envíos ─────────────────────────────────────────────────────────────

export const shippingZoneSchema = z
  .object({
    id: z.string().optional(),
    /** '*' = resto del país */
    department: z.string().trim().min(1, 'Elige el departamento').max(60),
    city: optionalText(80),
    price: int('Costo', 1_000_000),
    freeFrom: optionalInt('Envío gratis desde'),
    estimatedDays: z.string().trim().min(3, 'Escribe el tiempo de entrega').max(60),
    isActive: z.boolean().default(true),
  })
  .transform(z => (z.department === '*' ? { ...z, city: null } : z));
export type ShippingZoneInput = z.input<typeof shippingZoneSchema>;

// ── Portada ────────────────────────────────────────────────────────────

export const heroSlideSchema = z.object({
  id: z.string().optional(),
  title: z.string().trim().min(2, 'Escribe el título').max(60),
  highlight: optionalText(60),
  subtitle: optionalText(200),
  ctaLabel: optionalText(40),
  ctaHref: link,
  mediaUrl: imageUrl,
  isActive: z.boolean().default(true),
});
export type HeroSlideInput = z.input<typeof heroSlideSchema>;

// ── Looks ("Compra el look") ───────────────────────────────────────────

export const shopLookSchema = z.object({
  id: z.string().optional(),
  imageUrl: imageUrl.refine(v => Boolean(v), 'Sube la foto del look'),
  alt: z.string().trim().min(5, 'Describe la foto en pocas palabras').max(160, 'Máximo 160 caracteres'),
  productIds: z.array(z.string().min(1)).min(1, 'Elige al menos una pieza').max(6, 'Máximo 6 piezas'),
  isActive: z.boolean().default(true),
});
export type ShopLookInput = z.input<typeof shopLookSchema>;

// ── Clientas ───────────────────────────────────────────────────────────

export const customerNotesSchema = z.object({
  id: z.string().min(1),
  notes: optionalText(2000),
  acceptsMarketing: z.boolean(),
});

// ── Equipo ─────────────────────────────────────────────────────────────

export const STAFF_ROLE_OPTIONS = ['OPERATOR', 'SUPER_ADMIN'] as const;

export const teamMemberSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email('Correo inválido')),
  role: z.enum(STAFF_ROLE_OPTIONS, 'Elige el rol'),
});
