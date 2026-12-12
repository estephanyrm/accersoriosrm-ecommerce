import { z } from 'zod';
import { isYMD } from '@/lib/dates';
import { OFFLINE_CHANNELS, OFFLINE_PAYMENT_METHODS } from '@/lib/labels';

// Mensajes de validación en español
z.config(z.locales.es());

const money = (label: string) =>
  z.coerce.number<string | number>().int(`${label}: solo números enteros`).min(0, `${label} no puede ser negativo`).max(100_000_000);
const optionalText = (max: number) => z.string().trim().max(max).optional().transform(v => v || null);
const ymd = z.string().refine(isYMD, 'Elige una fecha válida');

export const EXPENSE_CATEGORIES = ['INVENTORY', 'PACKAGING', 'ADVERTISING', 'SHIPPING', 'PAYMENT_FEES', 'SOFTWARE', 'OTHER'] as const;

export const expenseSchema = z.object({
  id: z.string().optional(),
  date: ymd,
  category: z.enum(EXPENSE_CATEGORIES, 'Elige una categoría'),
  description: z.string().trim().min(2, 'Describe el gasto').max(200),
  amount: money('Valor').refine(v => v > 0, 'El valor debe ser mayor a 0'),
  supplier: optionalText(120),
  sourceAccount: optionalText(60),
  receiptUrl: z
    .string()
    .trim()
    .max(500)
    .optional()
    .nullable()
    .transform(v => v || null)
    .refine(v => !v || v.startsWith('/') || /^https:\/\//.test(v), 'URL inválida'),
  receiptPublicId: z.string().max(200).optional().nullable(),
});
export type ExpenseInput = z.input<typeof expenseSchema>;
export type ExpenseData = z.output<typeof expenseSchema>;

export const saleLineSchema = z
  .object({
    /** Variante del catálogo; vacío = pieza que no está en el catálogo */
    variantId: z.string().optional().transform(v => v || null),
    name: z.string().trim().max(160).default(''),
    quantity: z.coerce.number<string | number>().int('Cantidad entera').min(1, 'Mínimo 1').max(1000),
    unitPrice: money('Precio'),
    /** Solo para piezas fuera del catálogo */
    unitCost: money('Costo').default(0),
  })
  .refine(l => l.variantId || l.name.length >= 2, { message: 'Escribe el nombre de la pieza', path: ['name'] });

export const manualSaleSchema = z.object({
  date: ymd,
  channel: z.enum(OFFLINE_CHANNELS, 'Elige el canal'),
  paymentMethod: z.enum(OFFLINE_PAYMENT_METHODS, 'Elige el medio de pago'),
  delivered: z.boolean().default(true),
  customerName: z.string().trim().max(120).default(''),
  customerPhone: z
    .string()
    .trim()
    .max(20)
    .default('')
    .refine(v => !v || /^\+?\d[\d\s-]{6,}$/.test(v), 'Celular inválido'),
  customerEmail: z
    .string()
    .trim()
    .toLowerCase()
    .max(160)
    .default('')
    .refine(v => !v || z.email().safeParse(v).success, 'Correo inválido'),
  city: optionalText(80),
  discount: money('Descuento').default(0),
  shippingCost: money('Envío').default(0),
  note: optionalText(500),
  lines: z.array(saleLineSchema).min(1, 'Agrega al menos una pieza').max(50),
});
export type ManualSaleInput = z.input<typeof manualSaleSchema>;
export type ManualSaleData = z.output<typeof manualSaleSchema>;

export const marginSchema = z.coerce.number<string | number>().int().min(1, 'Entre 1 y 95 %').max(95, 'Entre 1 y 95 %');
