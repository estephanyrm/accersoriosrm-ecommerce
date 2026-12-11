import 'server-only';
import { headers } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import { cache } from 'react';
import { Role } from '@/generated/prisma/client';
import { auth } from './auth';

export const STAFF_ROLES: Role[] = [Role.SUPER_ADMIN, Role.OPERATOR];

/** Sesión del request actual (memoizada por request) */
export const getSession = cache(async () => auth.api.getSession({ headers: await headers() }));

export type StaffSession = NonNullable<Awaited<ReturnType<typeof getSession>>> & { user: { role: Role } };

/** Exige sesión de equipo. Úsalo en cada página y acción del panel (no basta con el proxy). */
export async function requireStaff(allowed: Role[] = STAFF_ROLES, next = '/admin'): Promise<StaffSession> {
  const session = await getSession();
  if (!session) redirect(`/ingresar?next=${encodeURIComponent(next)}`);
  if (!allowed.includes(session.user.role as Role)) notFound();
  return session as StaffSession;
}

/** Igual que requireStaff, pero para acciones: lanza en vez de redirigir */
export async function assertStaff(allowed: Role[] = STAFF_ROLES): Promise<StaffSession> {
  const session = await getSession();
  if (!session || !allowed.includes(session.user.role as Role)) throw new Error('No autorizado');
  return session as StaffSession;
}

export async function requireUser(next = '/cuenta') {
  const session = await getSession();
  if (!session) redirect(`/ingresar?next=${encodeURIComponent(next)}`);
  return session;
}

export const isStaff = (role?: string | null) => STAFF_ROLES.includes(role as Role);
