import 'server-only';
import type { PickerProduct } from '@/components/admin/ProductPicker';
import { db } from './db';

/** Catálogo para los selectores del panel (looks y "Completa el look"): sin archivados */
export async function getPickerProducts(): Promise<PickerProduct[]> {
  const rows = await db.product.findMany({
    where: { status: { not: 'ARCHIVED' } },
    orderBy: { name: 'asc' },
    select: {
      id: true,
      name: true,
      status: true,
      category: { select: { name: true, isActive: true } },
      media: { where: { type: 'IMAGE' }, orderBy: { sortOrder: 'asc' }, take: 1, select: { url: true } },
    },
  });
  return rows.map(p => ({
    id: p.id,
    name: p.name,
    image: p.media[0]?.url ?? null,
    category: p.category.name,
    active: p.status === 'ACTIVE' && p.category.isActive,
  }));
}
