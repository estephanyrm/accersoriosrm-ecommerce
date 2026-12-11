import { ProductGridSkeleton } from '@/components/catalog/ProductGrid';

export default function Loading() {
  return (
    <main className="flex-1">
      <div className="border-b bg-rm-sand/50">
        <div className="container py-10 md:py-14">
          <div className="h-3 w-32 animate-pulse rounded bg-rm-sand" />
          <div className="mt-4 h-10 w-56 animate-pulse rounded bg-rm-sand" />
        </div>
      </div>
      <div className="container py-10">
        <ProductGridSkeleton />
      </div>
    </main>
  );
}
