import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { getProducts, searchProducts } from '@/server/catalog';
import { quoteShipping } from '@/server/checkout/pricing';
import { rateLimit } from '@/server/rate-limit';
import type { ProductCardData } from '@/lib/catalog';

const CATEGORY_SLUGS = ['anillos', 'aretes', 'collares', 'earcuffs', 'pulseras'] as const;

const querySchema = z.discriminatedUnion('accion', [
  z.object({ accion: z.literal('buscar'), q: z.string().trim().min(2).max(80) }),
  z.object({
    accion: z.literal('regalo'),
    min: z.coerce.number().int().nonnegative().optional(),
    max: z.coerce.number().int().positive().optional(),
    categoria: z.enum(CATEGORY_SLUGS).optional(),
  }),
  z.object({
    accion: z.literal('envio'),
    departamento: z.string().trim().min(2).max(60),
    ciudad: z.string().trim().min(2).max(60),
  }),
]);

const STOPWORDS = new Set(
  'busco buscar quiero tienen tienes tiene algun alguna algo para regalo regalar como cuanto cuesta precio valor esta estan donde cual cuales unos unas este esta esos esas porfa favor hola gracias necesito quisiera venden vende'.split(' '),
);

const normalize = (value: string) =>
  value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

/** "perlas" → "perla", "collares" → "collar": la búsqueda por contenido encuentra ambas formas */
const singular = (word: string) =>
  /[rlndz]es$/.test(word) && word.length > 5 ? word.slice(0, -2) : word.endsWith('s') ? word.slice(0, -1) : word;

const toItem = (p: ProductCardData) => ({
  slug: p.slug,
  name: p.name,
  price: p.price,
  image: p.images[0]?.url ?? null,
  inStock: p.inStock,
});

/** Datos para el chat de la tienda (sin IA): búsqueda, ideas para regalar y cotización de envío */
export async function GET(request: NextRequest) {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'local';
  if (!(await rateLimit(`assistant:${ip}`, 60, 10 * 60_000)))
    return NextResponse.json({ error: 'Demasiadas consultas. Espera unos minutos.' }, { status: 429 });

  const parsed = querySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!parsed.success) return NextResponse.json({ error: 'Consulta inválida.' }, { status: 400 });
  const query = parsed.data;

  switch (query.accion) {
    case 'buscar': {
      // Busca palabra por palabra ("busco aretes de perlas" → "perlas", "aretes") y junta resultados
      // Se conservan las tildes: la búsqueda en la base las distingue ("corazón")
      const words = [...new Set(query.q.toLowerCase().split(/[^\p{L}\p{N}]+/u))]
        .filter(w => w.length >= 4 && !STOPWORDS.has(normalize(w)))
        .map(singular)
        .sort((a, b) => b.length - a.length)
        .slice(0, 3);
      // Primero las piezas que coinciden con más palabras ("aretes" y "perlas" antes que solo "aretes")
      const found = new Map<string, { product: ProductCardData; hits: number }>();
      for (const results of await Promise.all(words.map(word => searchProducts(word, 24)))) {
        for (const product of results) {
          const entry = found.get(product.slug);
          if (entry) entry.hits++;
          else found.set(product.slug, { product, hits: 1 });
        }
      }
      const ranked = [...found.values()].sort((a, b) => b.hits - a.hits || Number(b.product.inStock) - Number(a.product.inStock));
      return NextResponse.json({ products: ranked.slice(0, 3).map(e => toItem(e.product)) });
    }
    case 'regalo': {
      const results = await getProducts({
        categorySlug: query.categoria,
        filters: { min: query.min, max: query.max, stock: true },
      });
      return NextResponse.json({ products: results.slice(0, 3).map(toItem), total: results.length });
    }
    case 'envio': {
      const quote = await quoteShipping(query.departamento, query.ciudad, 0);
      return NextResponse.json({ quote });
    }
  }
}
