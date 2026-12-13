import { NextResponse, type NextRequest } from 'next/server';
import { searchProducts } from '@/server/catalog';
import { rateLimit } from '@/server/rate-limit';

export async function GET(request: NextRequest) {
  // Límite por persona para que un bot no sature la base con búsquedas distintas
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'local';
  if (!(await rateLimit(`search:${ip}`, 90, 60_000))) return NextResponse.json([], { status: 429 });

  const q = (request.nextUrl.searchParams.get('q') ?? '').slice(0, 80);
  const results = await searchProducts(q, 6);
  return NextResponse.json(
    results.map(p => ({
      slug: p.slug,
      name: p.name,
      price: p.price,
      hasPriceRange: p.hasPriceRange,
      category: p.categoryName,
      image: p.images[0]?.url ?? null,
    })),
    { headers: { 'Cache-Control': 'public, max-age=60, stale-while-revalidate=300' } },
  );
}
