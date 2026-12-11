'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Check, Copy, Loader2, Mail } from 'lucide-react';
import Link from 'next/link';
import { useState, useTransition } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { newsletterSchema, type NewsletterInput } from '@/lib/validation/newsletter';
import { subscribeNewsletter } from '@/server/actions/newsletter';

/** Captura de suscripciones con validación instantánea y cupón de primera compra (PRD §3.2) */
export const Newsletter = () => {
  const [pending, startTransition] = useTransition();
  const [coupon, setCoupon] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<NewsletterInput>({
    resolver: zodResolver(newsletterSchema),
    mode: 'onChange',
    defaultValues: { email: '', website: '' },
  });

  const onSubmit = (data: NewsletterInput) =>
    startTransition(async () => {
      const result = await subscribeNewsletter(data);
      if (result.ok) {
        setCoupon(result.coupon);
        if (result.alreadySubscribed) toast.info('Ya estabas suscrita. ¡Aquí tienes tu cupón!');
      } else {
        setError('email', { message: result.error });
      }
    });

  return (
    <section className="container py-20" aria-labelledby="newsletter">
      <div className="relative overflow-hidden rounded-2xl bg-rm-sand px-6 py-14 text-center md:px-16">
        <span aria-hidden className="pointer-events-none absolute -top-10 -left-6 font-swash text-[10rem] leading-none text-rm-gold/10">
          RM
        </span>
        <p className="tagline mb-3 text-xs text-rm-gold">Club Accesorios RM</p>
        <h2 id="newsletter" className="mx-auto max-w-xl text-3xl md:text-4xl">
          10 % de descuento en tu primera compra
        </h2>
        <p className="mx-auto mt-3 max-w-md text-muted-foreground">
          Suscríbete y recibe lanzamientos, preventas y promociones exclusivas antes que nadie.
        </p>

        {coupon ? (
          <div className="mx-auto mt-8 flex max-w-md animate-fade-up flex-col items-center gap-3">
            <p className="font-medium">¡Bienvenida al club! Usa este código en el checkout:</p>
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(coupon);
                setCopied(true);
                toast.success('Código copiado');
              }}
              className="flex items-center gap-3 rounded-full border-2 border-dashed border-rm-gold bg-white px-6 py-3 font-mono text-lg font-semibold tracking-widest"
            >
              {coupon}
              {copied ? <Check className="size-4 text-success" /> : <Copy className="size-4 text-muted-foreground" />}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="mx-auto mt-8 max-w-md text-left">
            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <Mail className="absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  placeholder="tu@correo.com"
                  aria-label="Correo electrónico"
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? 'newsletter-email-error' : undefined}
                  className="h-12 w-full rounded-full border bg-white pr-4 pl-11 outline-none focus-visible:ring-3 focus-visible:ring-ring/40 aria-invalid:border-destructive"
                  {...register('email')}
                />
              </div>
              <input type="text" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden {...register('website')} />
              <Button type="submit" size="xl" disabled={pending} className="rounded-full">
                {pending ? <Loader2 className="animate-spin" /> : 'Suscribirme'}
              </Button>
            </div>
            {errors.email && (
              <p id="newsletter-email-error" className="mt-2 pl-4 text-sm text-destructive">
                {errors.email.message}
              </p>
            )}
            <Controller
              control={control}
              name="acceptsPolicy"
              render={({ field }) => (
                <label className="mt-4 flex items-start gap-3 text-xs leading-relaxed text-muted-foreground">
                  <Checkbox
                    checked={field.value === true}
                    onCheckedChange={checked => field.onChange(checked ? true : undefined)}
                    aria-invalid={Boolean(errors.acceptsPolicy)}
                    className="mt-0.5"
                  />
                  <span>
                    Acepto la{' '}
                    <Link href="/legal/privacidad" className="underline hover:text-rm-gold">
                      política de tratamiento de datos personales
                    </Link>{' '}
                    y recibir comunicaciones comerciales de Accesorios RM.
                  </span>
                </label>
              )}
            />
            {errors.acceptsPolicy && <p className="mt-2 text-sm text-destructive">{errors.acceptsPolicy.message}</p>}
          </form>
        )}
      </div>
    </section>
  );
};
