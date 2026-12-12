'use server';

import { Role } from '@/generated/prisma/client';
import { dayStartCO } from '@/lib/dates';
import { couponSchema, type CouponInput } from '@/lib/validation/admin';
import { invalid, isUniqueError, type ActionResult } from '../action-result';
import { db } from '../db';
import { assertStaff } from '../session';

const assertAdmin = () => assertStaff([Role.SUPER_ADMIN]);

export async function saveCoupon(input: CouponInput): Promise<ActionResult> {
  await assertAdmin();
  const parsed = couponSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error.issues);
  const { id, startsAt, endsAt, ...rest } = parsed.data;
  const data = {
    ...rest,
    value: rest.type === 'FREE_SHIPPING' ? 0 : rest.value,
    // Vigencia en hora de Colombia: desde el inicio del primer día hasta el final del último
    startsAt: startsAt ? dayStartCO(startsAt) : null,
    endsAt: endsAt ? new Date(dayStartCO(endsAt).getTime() + 86_400_000 - 1) : null,
  };

  try {
    if (id) {
      const updated = await db.coupon.updateMany({ where: { id }, data });
      if (!updated.count) return { ok: false, error: 'El cupón ya no existe' };
    } else {
      await db.coupon.create({ data });
    }
  } catch (error) {
    if (isUniqueError(error)) return { ok: false, error: 'Ya existe un cupón con ese código', fieldErrors: { code: 'Ya está en uso' } };
    throw error;
  }
  return { ok: true };
}

export async function setCouponActive(id: string, isActive: boolean): Promise<ActionResult> {
  await assertAdmin();
  await db.coupon.updateMany({ where: { id }, data: { isActive } });
  return { ok: true };
}

/** Un cupón ya usado en pedidos no se borra (el historial lo referencia): se desactiva */
export async function deleteCoupon(id: string): Promise<ActionResult> {
  await assertAdmin();
  const coupon = await db.coupon.findUnique({ where: { id }, select: { _count: { select: { orders: true } } } });
  if (!coupon) return { ok: false, error: 'El cupón ya no existe' };
  if (coupon._count.orders > 0) {
    await db.coupon.update({ where: { id }, data: { isActive: false } });
    return { ok: false, error: 'Este cupón ya se usó en pedidos, así que lo desactivamos en lugar de eliminarlo.' };
  }
  await db.coupon.delete({ where: { id } });
  return { ok: true };
}
