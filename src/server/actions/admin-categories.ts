'use server';

import { updateTag } from 'next/cache';
import { categorySchema, RESERVED_SLUGS, type CategoryInput } from '@/lib/validation/admin';
import { invalid, isUniqueError, type ActionResult } from '../action-result';
import { CACHE_TAGS } from '../catalog';
import { db } from '../db';
import { assertStaff } from '../session';
import { deleteStoredFiles } from '../uploads';

const refresh = () => {
  updateTag(CACHE_TAGS.categories);
  updateTag(CACHE_TAGS.catalog);
};

export async function saveCategory(input: CategoryInput): Promise<ActionResult> {
  await assertStaff();
  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error.issues);
  const { id, ...data } = parsed.data;
  if (RESERVED_SLUGS.includes(data.slug))
    return { ok: false, error: 'Esa dirección ya la usa otra página de la tienda', fieldErrors: { slug: 'Elige otra dirección' } };

  try {
    if (id) {
      const previous = await db.category.findUnique({ where: { id }, select: { image: true } });
      if (!previous) return { ok: false, error: 'La categoría ya no existe' };
      await db.category.update({ where: { id }, data });
      if (previous.image !== data.image) await deleteStoredFiles([previous.image]);
    } else {
      const last = await db.category.aggregate({ _max: { sortOrder: true } });
      await db.category.create({ data: { ...data, sortOrder: (last._max.sortOrder ?? -1) + 1 } });
    }
  } catch (error) {
    if (isUniqueError(error)) return { ok: false, error: 'Ya existe una categoría con esa dirección', fieldErrors: { slug: 'Ya está en uso' } };
    throw error;
  }
  refresh();
  return { ok: true };
}

export async function deleteCategory(id: string): Promise<ActionResult> {
  await assertStaff();
  const category = await db.category.findUnique({ where: { id }, select: { image: true, _count: { select: { products: true } } } });
  if (!category) return { ok: false, error: 'La categoría ya no existe' };
  if (category._count.products > 0)
    return {
      ok: false,
      error: `Tiene ${category._count.products} ${category._count.products === 1 ? 'producto' : 'productos'}. Muévelos a otra categoría u ocúltala en lugar de eliminarla.`,
    };
  await db.category.delete({ where: { id } });
  await deleteStoredFiles([category.image]);
  refresh();
  return { ok: true };
}

/** Sube o baja una categoría un puesto en el orden de la tienda */
export async function moveCategory(id: string, direction: 'up' | 'down'): Promise<ActionResult> {
  await assertStaff();
  const all = await db.category.findMany({ orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }], select: { id: true } });
  const index = all.findIndex(c => c.id === id);
  const target = direction === 'up' ? index - 1 : index + 1;
  if (index < 0 || target < 0 || target >= all.length) return { ok: true };
  [all[index], all[target]] = [all[target], all[index]];
  await db.$transaction(all.map((c, i) => db.category.update({ where: { id: c.id }, data: { sortOrder: i } })));
  refresh();
  return { ok: true };
}
