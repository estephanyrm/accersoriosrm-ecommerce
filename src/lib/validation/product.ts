import { z } from 'zod';

// Mensajes de validación en español
z.config(z.locales.es());

const money = (label: string) => z.coerce.number<string | number>().int(`${label}: solo números enteros`).min(0, `${label} no puede ser negativo`).max(50_000_000);
const optionalMoney = z.preprocess(v => (v === '' || v === null || v === undefined ? undefined : v), money('Precio').optional());
const optionalText = (max: number) => z.string().trim().max(max).optional().transform(v => v || null);

export const variantSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1, 'Nombre de la variante').max(80),
  sku: z
    .string()
    .trim()
    .toUpperCase()
    .min(2, 'SKU requerido')
    .max(40)
    .regex(/^[A-Z0-9-]+$/, 'SKU: solo letras, números y guiones'),
  size: optionalText(30),
  thickness: optionalText(30),
  color: optionalText(30),
  price: optionalMoney,
  /** Foto que se muestra al elegir esta variante */
  imageUrl: z.string().trim().max(500).optional().nullable().transform(v => v || null),
  /** Solo se usa al crear la variante; después el stock se mueve desde Inventario */
  stock: z.coerce.number<string | number>().int().min(0).max(100_000).default(0),
  lowStockThreshold: z.coerce.number<string | number>().int().min(0).max(1000).default(3),
  isActive: z.boolean().default(true),
});

export const mediaSchema = z.object({
  id: z.string().optional(),
  type: z.enum(['IMAGE', 'VIDEO']).default('IMAGE'),
  url: z.string().trim().min(1).max(500).refine(v => v.startsWith('/') || /^https:\/\//.test(v), 'URL inválida'),
  publicId: z.string().max(200).optional().nullable(),
  alt: optionalText(160),
});

export const productSchema = z
  .object({
    id: z.string().optional(),
    name: z.string().trim().min(3, 'Nombre muy corto').max(120),
    slug: z
      .string()
      .trim()
      .min(3)
      .max(80)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Solo minúsculas, números y guiones'),
    description: z.string().trim().min(10, 'Escribe una descripción (mínimo 10 caracteres)').max(4000),
    categoryId: z.string().min(1, 'Elige una categoría'),
    status: z.enum(['DRAFT', 'ACTIVE', 'ARCHIVED']),
    finish: z.enum(['DORADO', 'PLATEADO', 'ORO_ROSA', 'MIXTO']),
    material: optionalText(120),
    price: money('Precio').refine(v => v > 0, 'El precio debe ser mayor a 0'),
    compareAtPrice: optionalMoney,
    costPrice: money('Costo').default(0),
    features: z.string().max(2000).default(''),
    careInstructions: optionalText(2000),
    sizeGuide: optionalText(2000),
    deliveryInfo: optionalText(2000),
    isBestSeller: z.boolean().default(false),
    isNewArrival: z.boolean().default(false),
    isOnSale: z.boolean().default(false),
    seoTitle: optionalText(70),
    seoDescription: optionalText(170),
    variants: z.array(variantSchema).min(1, 'Agrega al menos una variante').max(60),
    media: z.array(mediaSchema).max(20),
    /** Piezas elegidas para "Completa el look" en la ficha (vacío: se eligen solas) */
    complementIds: z.array(z.string().min(1)).max(4, 'Máximo 4 piezas').default([]),
  })
  .superRefine((p, ctx) => {
    if (p.compareAtPrice != null && p.compareAtPrice <= p.price)
      ctx.addIssue({ code: 'custom', path: ['compareAtPrice'], message: 'El precio anterior debe ser mayor al precio actual' });
    const skus = p.variants.map(v => v.sku.trim().toUpperCase());
    skus.forEach((sku, i) => {
      if (skus.indexOf(sku) !== i) ctx.addIssue({ code: 'custom', path: ['variants', i, 'sku'], message: 'SKU repetido' });
    });
    if (p.status === 'ACTIVE' && !p.media.some(m => m.type === 'IMAGE'))
      ctx.addIssue({ code: 'custom', path: ['media'], message: 'Para publicar el producto agrega al menos una foto' });
  });

export type ProductInput = z.input<typeof productSchema>;
export type ProductData = z.output<typeof productSchema>;

export const stockAdjustmentSchema = z.object({
  variantId: z.string().min(1),
  quantity: z.coerce.number<string | number>().int().refine(v => v !== 0, 'La cantidad no puede ser 0').refine(v => Math.abs(v) <= 10_000, 'Cantidad demasiado grande'),
  reason: z.enum(['RESTOCK', 'MANUAL_ADJUSTMENT', 'RETURN']),
  note: z.string().trim().max(300).optional(),
});

const wholeNumber = (message: string) =>
  z
    .union([z.number(), z.string().trim().regex(/^\d+$/, message)])
    .transform(Number)
    .pipe(z.number().int(message).min(0, message).max(99_999, 'Cantidad demasiado grande'));

/** Corrección del inventario: se escribe la cantidad real, no la diferencia */
export const stockEditSchema = z
  .object({
    variantId: z.string().min(1),
    /** Stock que veía la persona al editar; evita borrar una venta hecha en ese momento */
    expectedStock: wholeNumber('Actualiza la página e inténtalo de nuevo'),
    stock: wholeNumber('Escribe la cantidad con números, sin decimales'),
    lowStockThreshold: wholeNumber('Escribe el aviso con números, sin decimales'),
    reason: z.enum(['RESTOCK', 'MANUAL_ADJUSTMENT', 'RETURN']),
    note: z.string().trim().max(300).optional(),
  })
  .refine(v => v.reason === 'MANUAL_ADJUSTMENT' || v.stock >= v.expectedStock, {
    message: 'Para bajar la cantidad elige "Corregir un error, pérdida o daño"',
  });
