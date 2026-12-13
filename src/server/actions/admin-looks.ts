'use server';

import { updateTag } from 'next/cache';
import { shopLookSchema, type ShopLookInput } from '@/lib/validation/admin';
import { invalid, type ActionResult } from '../action-result';
import { CACHE_TAGS } from '../catalog';
import { db } from '../db';
import { assertStaff } from '../session';
import { deleteStoredFiles } from '../uploads';

const refresh = () => {
  updateTag(CACHE_TAGS.looks);
  updateTag(CACHE_TAGS.catalog);
};

export async function saveShopLook(input: ShopLookInput): Promise<ActionResult> {
  await assertStaff();
  const parsed = shopLookSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error.issues);
  const { id, productIds, imageUrl, ...rest } = parsed.data;
  const ids = [...new Set(productIds)];
  const found = await db.product.count({ where: { id: { in: ids } } });
  if (found !== ids.length) return { ok: false, error: 'Alguna de las piezas ya no existe; vuelve a elegirlas' };
  const products = { create: ids.map((productId, sortOrder) => ({ productId, sortOrder })) };

  if (id) {
    const previous = await db.shopLook.findUnique({ where: { id }, select: { imageUrl: true } });
    if (!previous) return { ok: false, error: 'El look ya no existe' };
    await db.$transaction([
      db.shopLookProduct.deleteMany({ where: { lookId: id } }),
      db.shopLook.update({ where: { id }, data: { ...rest, imageUrl: imageUrl!, products } }),
    ]);
    if (previous.imageUrl !== imageUrl) await deleteStoredFiles([previous.imageUrl]);
  } else {
    const last = await db.shopLook.aggregate({ _max: { sortOrder: true } });
    await db.shopLook.create({ data: { ...rest, imageUrl: imageUrl!, sortOrder: (last._max.sortOrder ?? -1) + 1, products } });
  }
  refresh();
  return { ok: true };
}

export async function deleteShopLook(id: string): Promise<ActionResult> {
  await assertStaff();
  const look = await db.shopLook.findUnique({ where: { id }, select: { imageUrl: true } });
  if (!look) return { ok: false, error: 'El look ya no existe' };
  await db.shopLook.delete({ where: { id } });
  await deleteStoredFiles([look.imageUrl]);
  refresh();
  return { ok: true };
}

export async function moveShopLook(id: string, direction: 'up' | 'down'): Promise<ActionResult> {
  await assertStaff();
  const all = await db.shopLook.findMany({ orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }], select: { id: true } });
  const index = all.findIndex(l => l.id === id);
  if (index < 0) return { ok: false, error: 'El look ya no existe' };
  const target = direction === 'up' ? index - 1 : index + 1;
  if (target < 0 || target >= all.length) return { ok: true };
  [all[index], all[target]] = [all[target], all[index]];
  await db.$transaction(all.map((l, i) => db.shopLook.update({ where: { id: l.id }, data: { sortOrder: i } })));
  refresh();
  return { ok: true };
}
