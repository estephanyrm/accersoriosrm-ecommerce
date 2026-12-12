'use server';

import { Role } from '@/generated/prisma/client';
import { teamMemberSchema } from '@/lib/validation/admin';
import { invalid, type ActionResult } from '../action-result';
import { db } from '../db';
import { assertStaff } from '../session';

const assertAdmin = () => assertStaff([Role.SUPER_ADMIN]);

/** Cierra las sesiones abiertas para que el nuevo rol aplique de inmediato */
const signOutEverywhere = (userId: string) => db.session.deleteMany({ where: { userId } });

const otherAdmins = (userId: string) => db.user.count({ where: { role: Role.SUPER_ADMIN, id: { not: userId }, banned: { not: true } } });

/** Da acceso al panel a una cuenta ya creada en la tienda */
export async function addTeamMember(input: { email: string; role: string }): Promise<ActionResult<{ name: string }>> {
  await assertAdmin();
  const parsed = teamMemberSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error.issues);
  const { email, role } = parsed.data;

  const user = await db.user.findUnique({ where: { email }, select: { id: true, name: true, role: true } });
  if (!user)
    return {
      ok: false,
      error: 'No hay una cuenta con ese correo. Pídele que se registre primero en la tienda (Crear cuenta) y vuelve a intentarlo.',
      fieldErrors: { email: 'Sin cuenta en la tienda' },
    };
  if (user.role !== Role.CUSTOMER) return { ok: false, error: `${user.name} ya es parte del equipo`, fieldErrors: { email: 'Ya tiene acceso' } };

  await db.user.update({ where: { id: user.id }, data: { role } });
  await signOutEverywhere(user.id);
  return { ok: true, name: user.name };
}

export async function changeTeamRole(userId: string, role: string): Promise<ActionResult> {
  const { user: me } = await assertAdmin();
  const parsed = teamMemberSchema.shape.role.safeParse(role);
  if (!parsed.success) return { ok: false, error: 'Rol inválido' };
  if (userId === me.id) return { ok: false, error: 'No puedes cambiar tu propio rol' };
  const target = await db.user.findUnique({ where: { id: userId }, select: { role: true } });
  if (!target || target.role === Role.CUSTOMER) return { ok: false, error: 'Esta persona ya no es parte del equipo' };
  if (target.role === Role.SUPER_ADMIN && parsed.data !== Role.SUPER_ADMIN && (await otherAdmins(userId)) === 0)
    return { ok: false, error: 'Debe quedar al menos una administradora' };

  await db.user.update({ where: { id: userId }, data: { role: parsed.data } });
  await signOutEverywhere(userId);
  return { ok: true };
}

/** Quita el acceso al panel; la persona conserva su cuenta de clienta */
export async function removeTeamMember(userId: string): Promise<ActionResult> {
  const { user: me } = await assertAdmin();
  if (userId === me.id) return { ok: false, error: 'No puedes quitarte el acceso a ti misma' };
  const target = await db.user.findUnique({ where: { id: userId }, select: { role: true } });
  if (!target || target.role === Role.CUSTOMER) return { ok: true };
  if (target.role === Role.SUPER_ADMIN && (await otherAdmins(userId)) === 0) return { ok: false, error: 'Debe quedar al menos una administradora' };

  await db.user.update({ where: { id: userId }, data: { role: Role.CUSTOMER } });
  await signOutEverywhere(userId);
  return { ok: true };
}
