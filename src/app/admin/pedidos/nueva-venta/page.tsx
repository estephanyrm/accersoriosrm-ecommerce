import { ArrowLeft } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ManualSaleForm, type SaleProduct } from '@/components/admin/ManualSaleForm';
import { PageHeader } from '@/components/admin/PageHeader';
import { ProductStatus } from '@/generated/prisma/client';
import { todayCO } from '@/lib/dates';
import { db } from '@/server/db';
import { getBusinessSettings } from '@/server/finance';
import { requireStaff } from '@/server/session';

export const metadata: Metadata = { title: 'Nueva venta' };

export default async function NewSalePage() {
  await requireStaff(undefined, '/admin/pedidos/nueva-venta');
  const [settings, variants] = await Promise.all([
    getBusinessSettings(),
    db.productVariant.findMany({
      where: { isActive: true, product: { status: { not: ProductStatus.ARCHIVED } } },
      orderBy: [{ product: { name: 'asc' } }, { sortOrder: 'asc' }],
      select: {
        id: true,
        name: true,
        sku: true,
        price: true,
        stock: true,
        product: {
          select: {
            name: true,
            price: true,
            costPrice: true,
            status: true,
            category: { select: { name: true } },
            media: { orderBy: { sortOrder: 'asc' }, take: 1, select: { url: true } },
          },
        },
      },
    }),
  ]);

  const products: SaleProduct[] = variants.map(v => ({
    variantId: v.id,
    name: v.product.name,
    variant: v.name === 'Única' ? null : v.name,
    sku: v.sku,
    category: v.product.category.name,
    price: v.price ?? v.product.price,
    cost: v.product.costPrice,
    stock: v.stock,
    image: v.product.media[0]?.url ?? null,
    draft: v.product.status === ProductStatus.DRAFT,
  }));

  return (
    <>
      <PageHeader
        title="Nueva venta"
        description="Registra lo que vendes por WhatsApp, Instagram, en persona o en ferias. Se descuenta del inventario y suma a tus ingresos."
        actions={
          <Link href="/admin/pedidos" className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="size-4" /> Pedidos
          </Link>
        }
      />
      <div className="p-6 lg:p-10">
        <ManualSaleForm products={products} today={todayCO()} defaultMargin={settings.defaultMarginPercent} />
      </div>
    </>
  );
}
