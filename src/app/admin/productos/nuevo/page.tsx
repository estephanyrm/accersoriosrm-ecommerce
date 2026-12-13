import type { Metadata } from 'next';
import { PageHeader } from '@/components/admin/PageHeader';
import { ProductForm } from '@/components/admin/ProductForm';
import { getPickerProducts } from '@/server/admin-picker';
import { db } from '@/server/db';
import { getBusinessSettings } from '@/server/finance';
import { requireStaff } from '@/server/session';

export const metadata: Metadata = { title: 'Nuevo producto' };

export default async function NewProductPage() {
  await requireStaff(undefined, '/admin/productos/nuevo');
  const [categories, settings, pickerProducts] = await Promise.all([
    db.category.findMany({ orderBy: { sortOrder: 'asc' }, select: { id: true, name: true } }),
    getBusinessSettings(),
    getPickerProducts(),
  ]);
  return (
    <>
      <PageHeader title="Nuevo producto" description="Se crea como borrador hasta que lo publiques." back={{ href: '/admin/productos', label: 'Volver a productos' }} />
      <div className="p-6 lg:p-10">
        <ProductForm
          categories={categories}
          pickerProducts={pickerProducts}
          defaultMargin={settings.defaultMarginPercent}
          defaultValues={{
            name: '',
            slug: '',
            description: '',
            categoryId: '',
            status: 'DRAFT',
            finish: 'DORADO',
            material: '',
            price: '',
            compareAtPrice: '',
            costPrice: '0',
            features: '',
            careInstructions: '',
            sizeGuide: '',
            deliveryInfo: '',
            isBestSeller: false,
            isNewArrival: true,
            isOnSale: false,
            seoTitle: '',
            seoDescription: '',
            variants: [{ name: 'Única', sku: '', stock: 0, lowStockThreshold: 3, isActive: true }],
            media: [],
          }}
        />
      </div>
    </>
  );
}
