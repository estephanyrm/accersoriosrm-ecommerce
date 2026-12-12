'use server';

import { customerNotesSchema } from '@/lib/validation/admin';
import { invalid, type ActionResult } from '../action-result';
import { db } from '../db';
import { assertStaff } from '../session';

/** Notas internas y permiso para enviarle promociones */
export async function saveCustomerNotes(input: { id: string; notes: string; acceptsMarketing: boolean }): Promise<ActionResult> {
  await assertStaff();
  const parsed = customerNotesSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error.issues);
  const { id, notes, acceptsMarketing } = parsed.data;
  const customer = await db.customer.findUnique({ where: { id }, select: { acceptsMarketing: true, newsletterSubscribedAt: true } });
  if (!customer) return { ok: false, error: 'La clienta ya no existe' };
  await db.customer.update({
    where: { id },
    data: {
      notes,
      acceptsMarketing,
      ...(acceptsMarketing && !customer.newsletterSubscribedAt && { newsletterSubscribedAt: new Date() }),
    },
  });
  return { ok: true };
}
