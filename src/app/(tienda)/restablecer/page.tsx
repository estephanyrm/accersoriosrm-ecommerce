import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ResetPasswordForm } from '@/components/auth/PasswordForms';
import { Skeleton } from '@/components/ui/skeleton';

export const metadata: Metadata = { title: 'Nueva contraseña', robots: { index: false, follow: false } };

export default function Page() {
  return (
    <main className="container flex flex-1 justify-center py-16">
      <div className="w-full max-w-md">
        <h1 className="text-center text-3xl">Crea una nueva contraseña</h1>
        <p className="mt-2 mb-8 text-center text-muted-foreground">Elige una contraseña segura de al menos 8 caracteres.</p>
        <Suspense fallback={<Skeleton className="h-48 w-full rounded-xl" />}>
          <ResetPasswordForm />
        </Suspense>
      </div>
    </main>
  );
}
