'use server';

import { DEPARTMENT_NAMES, normalizePlace } from '@/lib/colombia';
import { shippingZoneSchema, type ShippingZoneInput } from '@/lib/validation/admin';
import { invalid, type ActionResult } from '../action-result';
import { db } from '../db';
import { assertStaff } from '../session';

const REST_OF_COUNTRY = '*';
const KEEP_DEFAULT = 'La tarifa para el resto del país es obligatoria: sin ella, los pedidos de otras ciudades no se pueden cotizar. Cambia su precio en lugar de quitarla.';

export async function saveShippingZone(input: ShippingZoneInput): Promise<ActionResult> {
  await assertStaff();
  const parsed = shippingZoneSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error.issues);
  const { id, ...data } = parsed.data;
  if (data.department !== REST_OF_COUNTRY && !DEPARTMENT_NAMES.includes(data.department))
    return { ok: false, error: 'Elige un departamento de la lista', fieldErrors: { department: 'Departamento inválido' } };
  if (data.freeFrom != null && data.price === 0) data.freeFrom = null;

  // Una sola tarifa por departamento o ciudad (sin distinguir tildes ni mayúsculas)
  const zones = await db.shippingZone.findMany({ where: { department: data.department }, select: { id: true, city: true, isActive: true } });
  const key = data.city ? normalizePlace(data.city) : null;
  const duplicate = zones.find(z => z.id !== id && (z.city ? normalizePlace(z.city) : null) === key);
  if (duplicate)
    return {
      ok: false,
      error: data.city ? `Ya existe una tarifa para ${data.city}` : 'Ya existe una tarifa general para ese departamento',
      fieldErrors: { [data.city ? 'city' : 'department']: 'Ya tiene tarifa' },
    };

  if (id) {
    const previous = await db.shippingZone.findUnique({ where: { id }, select: { department: true } });
    if (!previous) return { ok: false, error: 'La tarifa ya no existe' };
    if (previous.department === REST_OF_COUNTRY && (data.department !== REST_OF_COUNTRY || !data.isActive)) return { ok: false, error: KEEP_DEFAULT };
    await db.shippingZone.update({ where: { id }, data });
  } else {
    await db.shippingZone.create({ data });
  }
  return { ok: true };
}

export async function deleteShippingZone(id: string): Promise<ActionResult> {
  await assertStaff();
  const zone = await db.shippingZone.findUnique({ where: { id }, select: { department: true } });
  if (!zone) return { ok: false, error: 'La tarifa ya no existe' };
  if (zone.department === REST_OF_COUNTRY) return { ok: false, error: KEEP_DEFAULT };
  await db.shippingZone.delete({ where: { id } });
  return { ok: true };
}
