import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="container my-24 flex flex-1 flex-col items-center gap-4 text-center">
      <p className="font-swash text-5xl text-rm-gold">Ups</p>
      <h1 className="text-2xl font-semibold">No encontramos esta página</h1>
      <Link href="/" className="underline hover:text-rm-gold">
        Volver al inicio
      </Link>
    </main>
  );
}
