import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Sobre nosotros',
  description: 'Conoce la historia de Accesorios RM, tienda de accesorios en Pereira.',
};

export default function AboutPage() {
  return (
    <main className="container my-12 flex-1">
      <h1 className="text-3xl font-semibold">Sobre nosotros</h1>
    </main>
  );
}
