import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Pulseras',
  description: 'Pulseras tejidas, con dijes y de piedras naturales.',
};

export default function BraceletsPage() {
  return (
    <main className="container my-12 flex-1">
      <h1 className="text-3xl font-semibold">Pulseras</h1>
    </main>
  );
}
