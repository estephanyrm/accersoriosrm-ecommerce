import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Earcuffs',
  description: 'Earcuffs para complementar tu estilo.',
};

export default function EarcuffsPage() {
  return (
    <main className="container my-12 flex-1">
      <h1 className="text-3xl font-semibold">Earcuffs</h1>
    </main>
  );
}
