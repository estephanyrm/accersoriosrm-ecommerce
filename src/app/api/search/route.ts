import { NextResponse, type NextRequest } from 'next/server';
import { searchProducts } from '@/server/catalog';

export async function GET(request: NextRequest) {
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
