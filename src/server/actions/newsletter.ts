'use server';

import { AcquisitionSource } from '@/generated/prisma/client';
import { newsletterSchema, WELCOME_COUPON, type NewsletterInput } from '@/lib/validation/newsletter';
import { db } from '../db';

export type NewsletterResult = { ok: true; coupon: string; alreadySubscribed: boolean } | { ok: false; error: string };

export async function subscribeNewsletter(input: NewsletterInput): Promise<NewsletterResult> {
  const parsed = newsletterSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? 'Datos inválidos' };

  const { email } = parsed.data;
  const now = new Date();

  try {
    const existing = await db.customer.findUnique({ where: { email }, select: { newsletterSubscribedAt: true } });
    await db.customer.upsert({
      where: { email },
      create: {
        email,
        source: AcquisitionSource.NEWSLETTER,
        acceptsMarketing: true,
        newsletterSubscribedAt: now,
        dataPolicyAcceptedAt: now,
      },
      update: {
        acceptsMarketing: true,
        dataPolicyAcceptedAt: now,
        newsletterSubscribedAt: existing?.newsletterSubscribedAt ?? now,
      },
    });
    // El correo de bienvenida con el cupón se envía desde el módulo de correos (Resend)
    return { ok: true, coupon: WELCOME_COUPON, alreadySubscribed: Boolean(existing?.newsletterSubscribedAt) };
  } catch (error) {
    console.error('[newsletter]', error);
    return { ok: false, error: 'No pudimos registrar tu correo. Inténtalo de nuevo.' };
  }
}
