import { z } from 'zod';
import { DEPARTMENT_NAMES } from '@/lib/colombia';

// Mensajes de validación en español
z.config(z.locales.es());

export const ONLINE_METHODS = ['WOMPI'] as const;
export const MANUAL_METHODS = ['BANK_TRANSFER', 'NEQUI', 'DAVIPLATA'] as const;
export const CHECKOUT_METHODS = [...ONLINE_METHODS, ...MANUAL_METHODS] as const;
export type CheckoutMethod = (typeof CHECKOUT_METHODS)[number];

export const cartLineSchema = z.object({
  variantId: z.string().min(1),
  quantity: z.number().int().min(1).max(20),
});

export const checkoutSchema = z.object({
  email: z.email('Escribe un correo válido').trim().toLowerCase().max(160),
  fullName: z.string().trim().min(3, 'Escribe tu nombre completo').max(120),
  phone: z
    .string()
    .trim()
    .transform(v => v.replace(/[\s()-]/g, ''))
    .pipe(z.string().regex(/^(\+?57)?3\d{9}$/, 'Escribe un celular colombiano válido (10 dígitos, empieza por 3)')),
  documentId: z
    .string()
    .trim()
    .max(20)
    .regex(/^[0-9A-Za-z.-]*$/, 'Documento inválido')
    .optional(),
  department: z.enum(DEPARTMENT_NAMES as [string, ...string[]], 'Elige un departamento'),
  city: z.string().trim().min(2, 'Escribe tu ciudad o municipio').max(80),
  line1: z.string().trim().min(5, 'Escribe la dirección completa').max(160),
  line2: z.string().trim().max(120).optional(),
  notes: z.string().trim().max(300).optional(),
  couponCode: z.string().trim().toUpperCase().max(40).optional(),
  paymentMethod: z.enum(CHECKOUT_METHODS, 'Elige un método de pago'),
  acceptsPolicy: z.literal(true, 'Debes aceptar los términos y la política de datos'),
  acceptsMarketing: z.boolean().optional(),
  items: z.array(cartLineSchema).min(1, 'Tu bolsa está vacía').max(50),
});

export type CheckoutInput = z.input<typeof checkoutSchema>;
export type CheckoutData = z.output<typeof checkoutSchema>;

/** +573001234567 */
export const toE164 = (phone: string) => `+57${phone.replace(/^\+?57/, '')}`;
