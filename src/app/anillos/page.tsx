import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Anillos',
  description: 'Anillos artesanales y de tendencia para toda ocasión.',
};

export default function RingsPage() {
  return (
    <main className="container my-12 flex-1">
      <h1 className="text-3xl font-semibold">Anillos</h1>
    </main>
  );
}
