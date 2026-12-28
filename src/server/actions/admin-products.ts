'use server';

import { updateTag } from 'next/cache';
import { z } from 'zod';
import { InventoryReason, Prisma, ProductStatus } from '@/generated/prisma/client';
import { productSchema, stockAdjustmentSchema, stockEditSchema, type ProductInput } from '@/lib/validation/product';
import { CACHE_TAGS } from '../catalog';
import { db } from '../db';
import { assertStaff } from '../session';
import { deleteStoredFiles } from '../uploads';

export type SaveResult = { ok: true; id: string } | { ok: false; error: string; fieldErrors?: Record<string, string> };

const refreshCatalog = (...slugs: (string | undefined)[]) => {
  updateTag(CACHE_TAGS.catalog);
  updateTag(CACHE_TAGS.categories);
  for (const slug of new Set(slugs.filter(Boolean) as string[])) updateTag(CACHE_TAGS.product(slug));
};

export async function saveProduct(input: ProductInput): Promise<SaveResult> {
  const { user } = await assertStaff();
  const parsed = productSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[issue.path.join('.')] ??= issue.message;
    return { ok: false, error: 'Revisa los campos marcados', fieldErrors };
  }
  const { id, variants, media, features, complementIds, ...data } = parsed.data;
  const productData = { ...data, features: features.split('\n').map(f => f.trim()).filter(Boolean) };
  const complements = [...new Set(complementIds)].filter(c => c !== id).map(c => ({ id: c }));

  try {
    const result = await db.$transaction(async tx => {
      const previous = id ? await tx.product.findUnique({ where: { id }, select: { slug: true } }) : null;
      if (id && !previous) throw new Error('Producto no encontrado');

      const product = id
        ? await tx.product.update({ where: { id }, data: { ...productData, complements: { set: complements } } })
        : await tx.product.create({ data: { ...productData, complements: { connect: complements } } });

      // Variantes: actualiza las existentes, crea las nuevas; las quitadas se desactivan si tienen ventas
      const existing = await tx.productVariant.findMany({
        where: { productId: product.id },
        select: { id: true, _count: { select: { orderItems: true } } },
      });
      const keep = new Set(variants.filter(v => v.id).map(v => v.id));
      for (const v of existing.filter(e => !keep.has(e.id))) {
        if (v._count.orderItems) await tx.productVariant.update({ where: { id: v.id }, data: { isActive: false } });
        else await tx.productVariant.delete({ where: { id: v.id } });
      }
      for (const [sortOrder, { id: variantId, stock, ...v }] of variants.entries()) {
        if (variantId && existing.some(e => e.id === variantId)) {
          await tx.productVariant.update({ where: { id: variantId }, data: { ...v, sortOrder } });
        } else {
          const created = await tx.productVariant.create({ data: { ...v, sortOrder, stock, productId: product.id } });
          if (stock > 0)
            await tx.inventoryMovement.create({
              data: { variantId: created.id, quantity: stock, reason: InventoryReason.RESTOCK, note: 'Stock inicial', userId: user.id },
            });
        }
      }

      // Medios: reemplaza el orden y elimina los quitados
      const keepMedia = media.filter(m => m.id).map(m => m.id!);
      const removed = await tx.productMedia.findMany({
        where: { productId: product.id, id: { notIn: keepMedia } },
        select: { url: true },
      });
      await tx.productMedia.deleteMany({ where: { productId: product.id, id: { notIn: keepMedia } } });
      for (const [sortOrder, { id: mediaId, ...m }] of media.entries()) {
        if (mediaId) await tx.productMedia.update({ where: { id: mediaId }, data: { ...m, sortOrder } });
        else await tx.productMedia.create({ data: { ...m, sortOrder, productId: product.id } });
      }
      return { product, previousSlug: previous?.slug, removedUrls: removed.map(m => m.url) };
    });

    await deleteStoredFiles(result.removedUrls).catch(error => console.error('[admin-products] cleanup', error));

    refreshCatalog(result.product.slug, result.previousSlug);
    return { ok: true, id: result.product.id };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      const target = String((error.meta as { target?: unknown })?.target ?? '');
      return target.includes('sku')
        ? { ok: false, error: 'Uno de los SKU ya existe en otro producto' }
        : { ok: false, error: 'Ya existe un producto con esa URL (slug)', fieldErrors: { slug: 'Esta URL ya está en uso' } };
    }
    console.error('[admin-products] save', error);
    return { ok: false, error: error instanceof Error ? error.message : 'No se pudo guardar' };
  }
}

export type DeleteProductResult = { ok: true; archived: boolean } | { ok: false; error: string };

/** Elimina un producto. Si ya está en algún pedido se archiva, para no dañar el historial de ventas. */
export async function deleteProduct(id: string): Promise<DeleteProductResult> {
  await assertStaff();
  if (typeof id !== 'string' || !id) return { ok: false, error: 'Producto no encontrado' };

  try {
    const product = await db.product.findUnique({ where: { id }, select: { slug: true, media: { select: { url: true } } } });
    if (!product) return { ok: false, error: 'Ese producto ya no existe' };

    // La condición va en el mismo borrado: un pedido que entre en ese momento no pierde su producto
    const { count } = await db.product.deleteMany({
      where: { id, orderItems: { none: {} }, variants: { none: { orderItems: { some: {} } } } },
    });
    if (count) await deleteStoredFiles(product.media.map(m => m.url)).catch(error => console.error('[admin-products] cleanup', error));
    else await db.product.update({ where: { id }, data: { status: ProductStatus.ARCHIVED } });

    refreshCatalog(product.slug);
    updateTag(CACHE_TAGS.looks);
    return { ok: true, archived: !count };
  } catch (error) {
    console.error('[admin-products] delete', error);
    return { ok: false, error: 'No se pudo eliminar. Inténtalo de nuevo.' };
  }
}

/** Ajuste de inventario con trazabilidad (entrada de mercancía, ajuste o devolución) */
export async function adjustStock(input: z.input<typeof stockAdjustmentSchema>) {
  const { user } = await assertStaff();
  const parsed = stockAdjustmentSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: parsed.error.issues[0]?.message ?? 'Datos inválidos' };
  const { variantId, quantity, reason, note } = parsed.data;

  try {
    const variant = await db.$transaction(async tx => {
      const { count } = await tx.productVariant.updateMany({
        where: { id: variantId, ...(quantity < 0 && { stock: { gte: -quantity } }) },
        data: { stock: { increment: quantity } },
      });
      if (!count) throw new Error('El stock no puede quedar negativo');
      await tx.inventoryMovement.create({ data: { variantId, quantity, reason, note, userId: user.id } });
      return tx.productVariant.findUniqueOrThrow({ where: { id: variantId }, select: { stock: true, product: { select: { slug: true } } } });
    });
    refreshCatalog(variant.product.slug);
    return { ok: true as const, stock: variant.stock };
  } catch (error) {
    return { ok: false as const, error: error instanceof Error ? error.message : 'No se pudo ajustar' };
  }
}

export type EditStockResult = { ok: true; stock: number } | { ok: false; error: string; currentStock?: number };

/** Corrige el inventario con la cantidad real. La diferencia queda en "Últimos movimientos". */
export async function editStock(input: z.input<typeof stockEditSchema>): Promise<EditStockResult> {
  const { user } = await assertStaff();
  const parsed = stockEditSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? 'Datos inválidos' };
  const { variantId, expectedStock, stock, lowStockThreshold, reason, note } = parsed.data;

  try {
    const result = await db.$transaction(async tx => {
      // Solo guarda si el stock sigue siendo el que se veía en pantalla
      const { count } = await tx.productVariant.updateMany({
        where: { id: variantId, stock: expectedStock },
        data: { stock, lowStockThreshold },
      });
      const variant = await tx.productVariant.findUnique({
        where: { id: variantId },
        select: { stock: true, product: { select: { slug: true } } },
      });
      if (!variant) return { ok: false as const, error: 'Esa pieza ya no existe' };
      if (!count)
        return {
          ok: false as const,
          error: `El stock cambió mientras editabas: ahora hay ${variant.stock}. Revisa la cantidad y guarda de nuevo.`,
          currentStock: variant.stock,
        };
      if (stock !== expectedStock)
        await tx.inventoryMovement.create({
          data: { variantId, quantity: stock - expectedStock, reason, note: note || `Inventario corregido: de ${expectedStock} a ${stock}`, userId: user.id },
        });
      return { ok: true as const, slug: variant.product.slug };
    });
    if (!result.ok) return result;
    refreshCatalog(result.slug);
    return { ok: true, stock };
  } catch (error) {
    console.error('[admin-products] editStock', error);
    return { ok: false, error: 'No se pudo guardar. Inténtalo de nuevo.' };
  }
}
