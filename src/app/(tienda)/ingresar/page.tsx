import type { Metadata } from 'next';
import { Suspense } from 'react';
import { LoginForm } from '@/components/auth/LoginForm';
import { Skeleton } from '@/components/ui/skeleton';

export const metadata: Metadata = { title: 'Ingresar', robots: { index: false, follow: false } };

export default function Page() {
  return (
    <main className="container flex flex-1 justify-center py-16">
      <div className="w-full max-w-md">
        <p className="mb-2 text-center font-swash text-4xl text-rm-gold">Accesorios RM</p>
        <h1 className="text-center text-3xl">Bienvenida de nuevo</h1>
        <p className="mt-2 mb-8 text-center text-muted-foreground">Accede para ver tus pedidos o administrar la tienda.</p>
        <Suspense fallback={<Skeleton className="h-72 w-full rounded-xl" />}>
          <LoginForm />
        </Suspense>
      </div>
    </main>
  );
}
