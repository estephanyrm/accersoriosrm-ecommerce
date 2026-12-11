import type { Metadata } from 'next';
import { Suspense } from 'react';
import { RegisterForm } from '@/components/auth/RegisterForm';
import { Skeleton } from '@/components/ui/skeleton';

export const metadata: Metadata = { title: 'Crear cuenta', robots: { index: false, follow: false } };

export default function Page() {
  return (
    <main className="container flex flex-1 justify-center py-16">
      <div className="w-full max-w-md">
        <p className="mb-2 text-center font-swash text-4xl text-rm-gold">Accesorios RM</p>
        <h1 className="text-center text-3xl">Crea tu cuenta</h1>
        <p className="mt-2 mb-8 text-center text-muted-foreground">Sigue tus pedidos y compra más rápido.</p>
        <Suspense fallback={<Skeleton className="h-72 w-full rounded-xl" />}>
          <RegisterForm />
        </Suspense>
      </div>
    </main>
  );
}
