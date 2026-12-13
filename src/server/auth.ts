import 'server-only';
import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { nextCookies } from 'better-auth/next-js';
import { AcquisitionSource } from '@/generated/prisma/client';
import { SITE_URL } from '@/lib/site';
import { db } from './db';
import { sendPasswordResetEmail, sendVerificationEmail } from './email';
import { env } from './env';

/**
 * Autenticación con correo y contraseña (hash scrypt). Roles: SUPER_ADMIN, OPERATOR, CUSTOMER.
 * El rol nunca se recibe del navegador (input: false); el equipo se administra desde /admin/equipo.
 */
export const auth = betterAuth({
  appName: 'Accesorios RM',
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL ?? SITE_URL,
  // En desarrollo el servidor puede quedar en 3000 o 3001
  trustedOrigins: env.NODE_ENV === 'production' ? [] : ['http://localhost:3000', 'http://localhost:3001'],
  database: prismaAdapter(db, { provider: 'postgresql' }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    autoSignIn: true,
    resetPasswordTokenExpiresIn: 60 * 60,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => sendPasswordResetEmail(user, url),
  },
  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }) => sendVerificationEmail(user, url),
  },
  user: {
    additionalFields: {
      role: { type: 'string', input: false, defaultValue: 'CUSTOMER', required: false },
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
    cookieCache: { enabled: true, maxAge: 60 },
  },
  rateLimit: {
    enabled: true,
    // En la base (tabla RateLimit): vale para todos los servidores de Vercel a la vez
    storage: 'database',
    window: 60,
    max: 60,
    customRules: {
      '/sign-in/email': { window: 60, max: 5 },
      '/sign-up/email': { window: 60, max: 3 },
      '/request-password-reset': { window: 300, max: 3 },
      '/send-verification-email': { window: 300, max: 3 },
    },
  },
  advanced: { useSecureCookies: env.NODE_ENV === 'production' },
  databaseHooks: {
    user: {
      create: {
        // Une la cuenta con su ficha del CRM (si ya compró o se suscribió con ese correo)
        after: async user => {
          const email = user.email.toLowerCase();
          const existing = await db.customer.findUnique({ where: { email } });
          if (existing) {
            if (!existing.userId)
              await db.customer.update({ where: { id: existing.id }, data: { userId: user.id, fullName: existing.fullName ?? user.name } });
          } else {
            await db.customer.create({
              data: { email, fullName: user.name, userId: user.id, source: AcquisitionSource.WEB_CHECKOUT },
            });
          }
        },
      },
    },
  },
  plugins: [nextCookies()],
});

export type AuthSession = typeof auth.$Infer.Session;
