'use server';

import { updateTag } from 'next/cache';
import { DEFAULT_HERO_IMAGE } from '@/lib/hero';
import { heroSlideSchema, type HeroSlideInput } from '@/lib/validation/admin';
import { invalid, type ActionResult } from '../action-result';
import { CACHE_TAGS } from '../catalog';
import { db } from '../db';
import { assertStaff } from '../session';
import { deleteStoredFiles } from '../uploads';

export async function saveHeroSlide(input: HeroSlideInput): Promise<ActionResult> {
  await assertStaff();
  const parsed = heroSlideSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error.issues);
  const { id, ...rest } = parsed.data;
  const data = { ...rest, mediaUrl: rest.mediaUrl ?? DEFAULT_HERO_IMAGE, mediaType: 'IMAGE' as const, posterUrl: null, publicId: null };

  if (id) {
    const previous = await db.heroSlide.findUnique({ where: { id }, select: { mediaUrl: true } });
    if (!previous) return { ok: false, error: 'El banner ya no existe' };
    await db.heroSlide.update({ where: { id }, data });
    if (previous.mediaUrl !== data.mediaUrl) await deleteStoredFiles([previous.mediaUrl]);
  } else {
    const last = await db.heroSlide.aggregate({ _max: { sortOrder: true } });
    await db.heroSlide.create({ data: { ...data, sortOrder: (last._max.sortOrder ?? -1) + 1 } });
  }
  updateTag(CACHE_TAGS.hero);
  return { ok: true };
}

export async function deleteHeroSlide(id: string): Promise<ActionResult> {
  await assertStaff();
  const slide = await db.heroSlide.findUnique({ where: { id }, select: { mediaUrl: true } });
  if (!slide) return { ok: false, error: 'El banner ya no existe' };
  await db.heroSlide.delete({ where: { id } });
  await deleteStoredFiles([slide.mediaUrl]);
  updateTag(CACHE_TAGS.hero);
  return { ok: true };
}

/** Pone un banner de primero: es el que se muestra en la página de inicio */
export async function moveHeroSlide(id: string, direction: 'up' | 'down' | 'top'): Promise<ActionResult> {
  await assertStaff();
  const all = await db.heroSlide.findMany({ orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }], select: { id: true } });
  const index = all.findIndex(s => s.id === id);
  if (index < 0) return { ok: false, error: 'El banner ya no existe' };
  if (direction === 'top') all.unshift(...all.splice(index, 1));
  else {
    const target = direction === 'up' ? index - 1 : index + 1;
    if (target < 0 || target >= all.length) return { ok: true };
    [all[index], all[target]] = [all[target], all[index]];
  }
  // Al ponerlo de primero también se activa, para que sea el que se ve
  await db.$transaction(all.map((s, i) => db.heroSlide.update({ where: { id: s.id }, data: { sortOrder: i, ...(direction === 'top' && s.id === id && { isActive: true }) } })));
  updateTag(CACHE_TAGS.hero);
  return { ok: true };
}
