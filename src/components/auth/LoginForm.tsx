'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { signIn } from '@/lib/auth-client';
import { safeNext } from '@/lib/labels';

const schema = z.object({
  email: z.email('Escribe un correo válido').trim().toLowerCase(),
  password: z.string().min(1, 'Escribe tu contraseña'),
});

export const LoginForm = () => {
  const params = useSearchParams();
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) });

  const onSubmit = async (values: z.infer<typeof schema>) => {
    setError(null);
    const { data, error } = await signIn.email({ email: values.email, password: values.password });
    if (error) {
      setError(error.status === 429 ? 'Demasiados intentos. Espera un minuto.' : 'Correo o contraseña incorrectos');
      return;
    }
    const role = (data?.user as { role?: string } | undefined)?.role;
    const fallback = role === 'SUPER_ADMIN' || role === 'OPERATOR' ? '/admin' : '/cuenta';
    // Navegación completa: el router guarda copias de /cuenta y /admin de antes de tener sesión
    // (que redirigen a /ingresar); con router.replace había que darle dos veces al botón.
    window.location.assign(safeNext(params.get('next'), fallback));
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <div>
        <Label htmlFor="email">Correo electrónico</Label>
        <Input id="email" type="email" autoComplete="email" className="mt-1.5 h-11 bg-white!" aria-invalid={Boolean(errors.email)} {...register('email')} />
        {errors.email && <p className="mt-1.5 text-sm text-destructive">{errors.email.message}</p>}
      </div>
      <div>
        <div className="flex items-baseline justify-between">
          <Label htmlFor="password">Contraseña</Label>
          <Link href="/recuperar" className="text-xs text-muted-foreground underline hover:text-foreground">
            ¿Olvidaste tu contraseña?
          </Link>
        </div>
        <Input id="password" type="password" autoComplete="current-password" className="mt-1.5 h-11 bg-white!" aria-invalid={Boolean(errors.password)} {...register('password')} />
        {errors.password && <p className="mt-1.5 text-sm text-destructive">{errors.password.message}</p>}
      </div>
      {error && (
        <p role="alert" className="rounded-lg bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" size="xl" className="w-full" disabled={isSubmitting}>
        {isSubmitting && <Loader2 className="animate-spin" />} Ingresar
      </Button>
      <p className="text-center text-sm text-muted-foreground">
        ¿No tienes cuenta?{' '}
        <Link href={`/registro${params.get('next') ? `?next=${encodeURIComponent(params.get('next')!)}` : ''}`} className="font-medium text-foreground underline">
          Crea una
        </Link>
      </p>
    </form>
  );
};
