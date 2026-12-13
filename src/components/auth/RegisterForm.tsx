'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { signUp } from '@/lib/auth-client';
import { safeNext } from '@/lib/labels';

const schema = z
  .object({
    name: z.string().trim().min(3, 'Escribe tu nombre completo').max(120),
    email: z.email('Escribe un correo válido').trim().toLowerCase(),
    password: z.string().min(8, 'Mínimo 8 caracteres').max(128),
    confirm: z.string(),
    acceptsPolicy: z.literal(true, 'Debes aceptar la política de datos'),
  })
  .refine(v => v.password === v.confirm, { path: ['confirm'], message: 'Las contraseñas no coinciden' });

type Values = z.input<typeof schema>;

export const RegisterForm = () => {
  const params = useSearchParams();
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema) });

  const onSubmit = async (values: Values) => {
    setError(null);
    const { error } = await signUp.email({ name: values.name, email: values.email, password: values.password });
    if (error) {
      setError(
        error.code === 'USER_ALREADY_EXISTS' || error.status === 422
          ? 'Ya existe una cuenta con este correo. Ingresa con tu contraseña.'
          : error.status === 429
            ? 'Demasiados intentos. Espera un minuto.'
            : 'No pudimos crear tu cuenta. Inténtalo de nuevo.',
      );
      return;
    }
    // Navegación completa: el router guarda copias de /cuenta y /admin de antes de tener sesión
    // (que redirigen a /ingresar); con router.replace había que darle dos veces al botón.
    window.location.assign(safeNext(params.get('next'), '/cuenta'));
  };

  const field = (name: keyof Values, label: string, type = 'text', autoComplete?: string) => (
    <div>
      <Label htmlFor={name}>{label}</Label>
      <Input
        id={name}
        type={type}
        autoComplete={autoComplete}
        className="mt-1.5 h-11 bg-white!"
        aria-invalid={Boolean(errors[name])}
        {...register(name)}
      />
      {errors[name] && <p className="mt-1.5 text-sm text-destructive">{errors[name]?.message}</p>}
    </div>
  );

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      {field('name', 'Nombre completo', 'text', 'name')}
      {field('email', 'Correo electrónico', 'email', 'email')}
      {field('password', 'Contraseña', 'password', 'new-password')}
      {field('confirm', 'Confirma la contraseña', 'password', 'new-password')}
      <Controller
        control={control}
        name="acceptsPolicy"
        render={({ field: f }) => (
          <label className="flex items-start gap-3 text-xs leading-relaxed text-muted-foreground">
            <Checkbox checked={f.value === true} onCheckedChange={c => f.onChange(c ? true : undefined)} className="mt-0.5 bg-white" />
            <span>
              Acepto los{' '}
              <Link href="/legal/terminos" className="underline">
                términos
              </Link>{' '}
              y la{' '}
              <Link href="/legal/privacidad" className="underline">
                política de tratamiento de datos personales
              </Link>
              .
            </span>
          </label>
        )}
      />
      {errors.acceptsPolicy && <p className="text-sm text-destructive">{errors.acceptsPolicy.message}</p>}
      {error && (
        <p role="alert" className="rounded-lg bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" size="xl" className="w-full" disabled={isSubmitting}>
        {isSubmitting && <Loader2 className="animate-spin" />} Crear cuenta
      </Button>
      <p className="text-center text-sm text-muted-foreground">
        ¿Ya tienes cuenta?{' '}
        <Link href="/ingresar" className="font-medium text-foreground underline">
          Ingresa
        </Link>
      </p>
    </form>
  );
};
