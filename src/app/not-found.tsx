import Link from 'next/link';
import StoreLayout from './(tienda)/layout';

/** 404 global: se muestra con el encabezado y pie de la tienda */
export default function NotFound() {
  return (
    <StoreLayout params={Promise.resolve({})}>
      <main className="container my-24 flex flex-1 flex-col items-center gap-4 text-center">
        <p className="font-swash text-5xl text-rm-gold">Ups</p>
        <h1 className="text-2xl font-semibold">No encontramos esta página</h1>
        <Link href="/" className="underline hover:text-rm-gold">
          Volver al inicio
        </Link>
      </main>
    </StoreLayout>
  );
}
