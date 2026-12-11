import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ForgotPasswordForm } from '@/components/auth/PasswordForms';
import { Skeleton } from '@/components/ui/skeleton';

export const metadata: Metadata = { title: 'Recuperar contraseña', robots: { index: false, follow: false } };

export default function Page() {
  return (
    <main className="container flex flex-1 justify-center py-16">
      <div className="w-full max-w-md">
        <h1 className="text-center text-3xl">¿Olvidaste tu contraseña?</h1>
        <p className="mt-2 mb-8 text-center text-muted-foreground">Te enviaremos un enlace para crear una nueva.</p>
        <Suspense fallback={<Skeleton className="h-48 w-full rounded-xl" />}>
          <ForgotPasswordForm />
        </Suspense>
      </div>
    </main>
  );
}
