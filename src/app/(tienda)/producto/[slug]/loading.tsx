export default function Loading() {
  return (
    <main className="container flex-1 py-12" aria-busy>
      <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
        <div className="aspect-[4/5] animate-pulse rounded-xl bg-rm-sand" />
        <div className="flex flex-col gap-4">
          <div className="h-3 w-24 animate-pulse rounded bg-rm-sand" />
          <div className="h-10 w-3/4 animate-pulse rounded bg-rm-sand" />
          <div className="h-20 w-full animate-pulse rounded bg-rm-sand" />
          <div className="h-8 w-32 animate-pulse rounded bg-rm-sand" />
        </div>
      </div>
    </main>
  );
}
