import { ExternalLink } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { DeleteProductButton } from '@/components/admin/DeleteProductButton';
import { PageHeader } from '@/components/admin/PageHeader';
import { ProductForm } from '@/components/admin/ProductForm';
import { getPickerProducts } from '@/server/admin-picker';
import { db } from '@/server/db';
import { getBusinessSettings } from '@/server/finance';
import { requireStaff } from '@/server/session';

export const metadata: Metadata = { title: 'Editar producto' };

export default async function EditProductPage({ params }: PageProps<'/admin/productos/[id]'>) {
  const { id } = await params;
  await requireStaff(undefined, `/admin/productos/${id}`);
  const [product, categories, settings, pickerProducts] = await Promise.all([
    db.product.findUnique({
      where: { id },
      include: { variants: { orderBy: { sortOrder: 'asc' } }, media: { orderBy: { sortOrder: 'asc' } }, complements: { select: { id: true } }, _count: { select: { orderItems: true } } },
    }),
    db.category.findMany({ orderBy: { sortOrder: 'asc' }, select: { id: true, name: true } }),
    getBusinessSettings(),
    getPickerProducts(),
  ]);
  if (!product) notFound();

  const text = (v: string | null) => v ?? '';
  return (
    <>
      <PageHeader
        title={product.name}
        back={{ href: '/admin/productos', label: 'Volver a productos' }}
        description={`Actualizado ${product.updatedAt.toLocaleDateString('es-CO')}`}
        actions={
          <>
            {product.status === 'ACTIVE' && (
              <Link href={`/producto/${product.slug}`} target="_blank" className="mr-2 flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
                Ver en la tienda <ExternalLink className="size-3.5" />
              </Link>
            )}
            {!(product.status === 'ARCHIVED' && product._count.orderItems > 0) && (
              <DeleteProductButton id={product.id} name={product.name} hasOrders={product._count.orderItems > 0} withText />
            )}
          </>
        }
      />
      <div className="p-6 lg:p-10">
        <ProductForm
          key={product.updatedAt.toISOString()}
          categories={categories}
          pickerProducts={pickerProducts}
          defaultMargin={settings.defaultMarginPercent}
          defaultValues={{
            id: product.id,
            name: product.name,
            slug: product.slug,
            description: product.description,
            categoryId: product.categoryId,
            status: product.status,
            finish: product.finish,
            material: text(product.material),
            price: String(product.price),
            compareAtPrice: product.compareAtPrice != null ? String(product.compareAtPrice) : '',
            costPrice: String(product.costPrice),
            features: product.features.join('\n'),
            careInstructions: text(product.careInstructions),
            sizeGuide: text(product.sizeGuide),
            deliveryInfo: text(product.deliveryInfo),
            isBestSeller: product.isBestSeller,
            isNewArrival: product.isNewArrival,
            isOnSale: product.isOnSale,
            seoTitle: text(product.seoTitle),
            seoDescription: text(product.seoDescription),
            variants: product.variants.map(v => ({
              id: v.id,
              name: v.name,
              sku: v.sku,
              size: text(v.size),
              thickness: text(v.thickness),
              color: text(v.color),
              price: v.price != null ? String(v.price) : '',
              imageUrl: v.imageUrl ?? '',
              stock: String(v.stock),
              lowStockThreshold: String(v.lowStockThreshold),
              isActive: v.isActive,
            })),
            media: product.media.map(m => ({ id: m.id, type: m.type, url: m.url, publicId: m.publicId, alt: text(m.alt) })),
            complementIds: product.complements.map(c => c.id),
          }}
        />
      </div>
    </>
  );
}
