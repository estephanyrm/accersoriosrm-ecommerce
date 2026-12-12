import 'server-only';
import { z } from 'zod';

/** Variables de entorno del servidor. Las integraciones son opcionales: si faltan, esa función se desactiva. */
const schema = z.object({
  DATABASE_URL: z.string().min(1),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),

  // Autenticación (Better Auth)
  BETTER_AUTH_SECRET: z.string().min(32, 'BETTER_AUTH_SECRET debe tener al menos 32 caracteres'),
  BETTER_AUTH_URL: z.url().optional(),

  // Wompi (https://comercios.wompi.co → Desarrolladores)
  WOMPI_PUBLIC_KEY: z.string().startsWith('pub_').optional(),
  WOMPI_PRIVATE_KEY: z.string().startsWith('prv_').optional(),
  WOMPI_INTEGRITY_SECRET: z.string().min(1).optional(),
  WOMPI_EVENTS_SECRET: z.string().min(1).optional(),

  // Resend (correos transaccionales)
  RESEND_API_KEY: z.string().startsWith('re_').optional(),
  EMAIL_FROM: z.string().default('Accesorios RM <pedidos@accesoriosrm.com>'),
  STORE_NOTIFICATIONS_EMAIL: z.email().optional(),

  // Tareas programadas (Vercel Cron)
  CRON_SECRET: z.string().min(16).optional(),

  // Cloudinary (imágenes, videos y comprobantes)
  CLOUDINARY_CLOUD_NAME: z.string().optional(),
  CLOUDINARY_API_KEY: z.string().optional(),
  CLOUDINARY_API_SECRET: z.string().optional(),

  // Asistente con IA (Claude). Sin clave, el chat no se muestra.
  ANTHROPIC_API_KEY: z.string().min(1).optional(),
});

const parsed = schema.safeParse(
  Object.fromEntries(Object.entries(process.env).map(([k, v]) => [k, v === '' ? undefined : v])),
);
if (!parsed.success) {
  console.error('Variables de entorno inválidas:', z.flattenError(parsed.error).fieldErrors);
  throw new Error('Variables de entorno inválidas. Revisa .env (ver .env.example).');
}

export const env = parsed.data;

export const integrations = {
  wompi: Boolean(env.WOMPI_PUBLIC_KEY && env.WOMPI_INTEGRITY_SECRET && env.WOMPI_EVENTS_SECRET),
  email: Boolean(env.RESEND_API_KEY),
  cloudinary: Boolean(env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET),
  assistant: Boolean(env.ANTHROPIC_API_KEY),
};
