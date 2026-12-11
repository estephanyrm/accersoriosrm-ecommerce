import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Collares',
  description: 'Collares artesanales y de tendencia para toda ocasión.',
};

export default function NecklacesPage() {
  return (
    <main className="container my-12 flex-1">
      <h1 className="text-3xl font-semibold">Collares</h1>
    </main>
  );
}
