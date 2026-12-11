import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Aretes',
  description: 'Aretes artesanales y de tendencia para toda ocasión.',
};

export default function EarringsPage() {
  return (
    <main className="container my-12 flex-1">
      <h1 className="text-3xl font-semibold">Aretes</h1>
    </main>
  );
}
