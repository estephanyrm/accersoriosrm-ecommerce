'use client';

import { CheckCircle2, Loader2, MailCheck } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState, useTransition } from 'react';
import { toast } from '@/lib/toast';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { requestPasswordReset, resetPassword, sendVerificationEmail } from '@/lib/auth-client';

export const ForgotPasswordForm = () => {
  const [sent, setSent] = useState(false);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (sent)
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl bg-rm-sand/60 p-8 text-center">
        <MailCheck className="size-8 text-rm-gold" />
        <p>Si existe una cuenta con ese correo, te enviamos un enlace para crear una nueva contraseña. Revisa también la carpeta de spam.</p>
      </div>
    );

  return (
    <form
      noValidate
      className="space-y-4"
      action={data =>
        start(async () => {
          const email = z.email().safeParse(String(data.get('email') ?? '').trim().toLowerCase());
          if (!email.success) return setError('Escribe un correo válido');
          const { error } = await requestPasswordReset({ email: email.data, redirectTo: '/restablecer' });
          if (error?.status === 429) return setError('Demasiados intentos. Espera unos minutos.');
          setSent(true); // misma respuesta exista o no la cuenta
        })
      }
    >
      <div>
        <Label htmlFor="email">Correo electrónico</Label>
        <Input id="email" name="email" type="email" autoComplete="email" className="mt-1.5 h-11 bg-white!" />
        {error && <p className="mt-1.5 text-sm text-destructive">{error}</p>}
      </div>
      <Button type="submit" size="xl" className="w-full" disabled={pending}>
        {pending && <Loader2 className="animate-spin" />} Enviar enlace
      </Button>
      <p className="text-center text-sm">
        <Link href="/ingresar" className="underline">
          Volver a ingresar
        </Link>
      </p>
    </form>
  );
};

export const ResetPasswordForm = () => {
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get('token');
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(params.get('error') ? 'El enlace no es válido o ya venció. Solicita uno nuevo.' : null);

  if (!token)
    return (
      <div className="space-y-4 text-center">
        <p className="text-destructive">{error ?? 'Enlace incompleto.'}</p>
        <Link href="/recuperar" className="underline">
          Solicitar un nuevo enlace
        </Link>
      </div>
    );

  return (
    <form
      noValidate
      className="space-y-4"
      action={data =>
        start(async () => {
          const password = String(data.get('password') ?? '');
          if (password.length < 8) return setError('La contraseña debe tener mínimo 8 caracteres');
          if (password !== data.get('confirm')) return setError('Las contraseñas no coinciden');
          const { error } = await resetPassword({ newPassword: password, token });
          if (error) return setError('El enlace no es válido o ya venció. Solicita uno nuevo.');
          toast.success('Contraseña actualizada. Ya puedes ingresar.');
          router.replace('/ingresar');
        })
      }
    >
      <div>
        <Label htmlFor="password">Nueva contraseña</Label>
        <Input id="password" name="password" type="password" autoComplete="new-password" className="mt-1.5 h-11 bg-white!" />
      </div>
      <div>
        <Label htmlFor="confirm">Confirma la contraseña</Label>
        <Input id="confirm" name="confirm" type="password" autoComplete="new-password" className="mt-1.5 h-11 bg-white!" />
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <Button type="submit" size="xl" className="w-full" disabled={pending}>
        {pending && <Loader2 className="animate-spin" />} Guardar contraseña
      </Button>
    </form>
  );
};

export const VerifyEmailNotice = ({ email }: { email: string }) => {
  const [pending, start] = useTransition();
  const [sent, setSent] = useState(false);
  return (
    <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-amber-300 bg-amber-50 p-5">
      <MailCheck className="size-6 text-amber-700" />
      <p className="flex-1 text-sm">
        Confirma tu correo <strong>{email}</strong> para ver tus pedidos. Te enviamos un enlace al crear tu cuenta.
      </p>
      {sent ? (
        <span className="flex items-center gap-1.5 text-sm text-success">
          <CheckCircle2 className="size-4" /> Enviado
        </span>
      ) : (
        <Button
          variant="outline"
          disabled={pending}
          onClick={() =>
            start(async () => {
              const { error } = await sendVerificationEmail({ email, callbackURL: '/cuenta' });
              if (error) toast.error(error.status === 429 ? 'Espera unos minutos para reenviarlo' : 'No pudimos enviarlo');
              else setSent(true);
            })
          }
        >
          {pending && <Loader2 className="animate-spin" />} Reenviar enlace
        </Button>
      )}
    </div>
  );
};
