import { z } from 'zod';

// Mensajes de validación en español
z.config(z.locales.es());

export const WELCOME_COUPON = 'BIENVENIDA10';

export const newsletterSchema = z.object({
  email: z.email('Escribe un correo válido').trim().toLowerCase().max(160),
  acceptsPolicy: z.literal(true, 'Debes aceptar la política de tratamiento de datos'),
  /** Campo trampa para bots: debe llegar vacío */
  website: z.string().max(0).optional(),
});

export type NewsletterInput = z.input<typeof newsletterSchema>;
