import 'server-only';
import type Anthropic from '@anthropic-ai/sdk';
import { z } from 'zod';
import { formatCOP } from '@/lib/format';
import { getProductBySlug, searchProducts } from '../catalog';
import { quoteShipping } from '../checkout/pricing';

/** Pieza que el chat puede mostrar como tarjeta cuando el asistente la enlaza */
export type AssistantProduct = { slug: string; name: string; price: number; image: string | null; inStock: boolean };

type ToolOutput = { content: string; products?: AssistantProduct[]; isError?: boolean };

const SearchInput = z.object({ consulta: z.string().trim().min(2).max(80) }).strict();
const ProductInput = z.object({ slug: z.string().trim().min(1).max(120) }).strict();
const ShippingInput = z
  .object({
    departamento: z.string().trim().min(2).max(60),
    ciudad: z.string().trim().min(2).max(60),
    subtotal: z.number().int().min(0).max(100_000_000).optional(),
  })
  .strict();

/** Definiciones en orden fijo (forman parte del prefijo cacheado) */
export const ASSISTANT_TOOLS: Anthropic.Beta.BetaTool[] = [
  {
    name: 'buscar_productos',
    description:
      'Busca piezas publicadas por palabra clave en nombre, descripción, material o categoría (p. ej. "perlas", "corazón", "san judas"). Devuelve hasta 6 piezas con slug, precio y disponibilidad.',
    input_schema: {
      type: 'object',
      properties: { consulta: { type: 'string', description: 'Palabra o frase corta a buscar' } },
      required: ['consulta'],
      additionalProperties: false,
    },
    strict: true,
    eager_input_streaming: true,
  },
  {
    name: 'ver_producto',
    description:
      'Devuelve el detalle de una pieza por su slug: descripción, material, acabado, características, cuidados, guía de tallas, variantes con precio y stock.',
    input_schema: {
      type: 'object',
      properties: { slug: { type: 'string', description: 'Slug exacto de la pieza, tomado del catálogo' } },
      required: ['slug'],
      additionalProperties: false,
    },
    strict: true,
    eager_input_streaming: true,
  },
  {
    name: 'cotizar_envio',
    description:
      'Calcula el costo y el tiempo estimado de envío a una ciudad de Colombia. Si conoces el valor de la compra, pásalo en subtotal para saber si el envío sale gratis.',
    input_schema: {
      type: 'object',
      properties: {
        departamento: { type: 'string', description: 'Departamento, p. ej. Risaralda' },
        ciudad: { type: 'string', description: 'Ciudad o municipio, p. ej. Pereira' },
        subtotal: { type: 'integer', description: 'Valor de la compra en pesos, sin envío (opcional)' },
      },
      required: ['departamento', 'ciudad'],
      additionalProperties: false,
    },
    eager_input_streaming: true,
  },
];

const invalid = (error: z.ZodError): ToolOutput => ({
  content: `Entrada inválida: ${z.prettifyError(error)}`,
  isError: true,
});

export async function runAssistantTool(name: string, input: unknown): Promise<ToolOutput> {
  switch (name) {
    case 'buscar_productos': {
      const parsed = SearchInput.safeParse(input);
      if (!parsed.success) return invalid(parsed.error);
      const results = await searchProducts(parsed.data.consulta, 6);
      if (!results.length) return { content: 'Sin resultados. Prueba otra palabra o recomienda desde el catálogo.' };
      return {
        content: results
          .map(
            p =>
              `${p.slug} | ${p.name} | ${p.categoryName} | ${p.hasPriceRange ? 'desde ' : ''}${formatCOP(p.price)} | ${p.inStock ? 'disponible' : 'AGOTADO'}`,
          )
          .join('\n'),
        products: results.map(p => ({
          slug: p.slug,
          name: p.name,
          price: p.price,
          image: p.images[0]?.url ?? null,
          inStock: p.inStock,
        })),
      };
    }

    case 'ver_producto': {
      const parsed = ProductInput.safeParse(input);
      if (!parsed.success) return invalid(parsed.error);
      const p = await getProductBySlug(parsed.data.slug);
      if (!p) return { content: `No existe una pieza publicada con el slug "${parsed.data.slug}".`, isError: true };
      const stock = p.variants.reduce((sum, v) => sum + v.stock, 0);
      const detail = [
        `Nombre: ${p.name}`,
        `Categoría: ${p.category.name}`,
        `Descripción: ${p.description}`,
        p.material && `Material: ${p.material}`,
        p.features.length > 0 && `Características: ${p.features.join('; ')}`,
        p.careInstructions && `Cuidados: ${p.careInstructions}`,
        p.sizeGuide && `Guía de tallas: ${p.sizeGuide}`,
        p.deliveryInfo && `Entrega: ${p.deliveryInfo}`,
        p.compareAtPrice && `Precio anterior: ${formatCOP(p.compareAtPrice)}`,
        `Variantes:\n${p.variants
          .map(v => `- ${v.name}: ${formatCOP(v.price)}, ${v.stock > 0 ? `${v.stock} disponibles` : 'agotada'}`)
          .join('\n')}`,
      ]
        .filter(Boolean)
        .join('\n');
      const image = p.media.find(m => m.type === 'IMAGE')?.url ?? null;
      const minPrice = Math.min(...p.variants.map(v => v.price), p.price);
      return {
        content: detail,
        products: [{ slug: p.slug, name: p.name, price: minPrice, image, inStock: stock > 0 }],
      };
    }

    case 'cotizar_envio': {
      const parsed = ShippingInput.safeParse(input);
      if (!parsed.success) return invalid(parsed.error);
      const { departamento, ciudad, subtotal = 0 } = parsed.data;
      const quote = await quoteShipping(departamento, ciudad, subtotal);
      if (!quote) return { content: 'No hay una tarifa configurada para ese destino. Ofrece WhatsApp.' };
      return {
        content: [
          `Envío a ${ciudad}, ${departamento}: ${quote.isFree ? 'gratis' : formatCOP(quote.price)}`,
          `Tiempo estimado: ${quote.estimatedDays}`,
          quote.freeFrom != null && !quote.isFree && `Envío gratis en compras desde ${formatCOP(quote.freeFrom)}`,
        ]
          .filter(Boolean)
          .join('\n'),
      };
    }

    default:
      return { content: `Herramienta desconocida: ${name}`, isError: true };
  }
}
