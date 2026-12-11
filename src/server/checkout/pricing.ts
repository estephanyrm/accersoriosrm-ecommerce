import 'server-only';
import { CouponType, OrderStatus, ProductStatus, type Prisma } from '@/generated/prisma/client';
import { normalizePlace } from '@/lib/colombia';
import { db } from '../db';

type Db = Prisma.TransactionClient | typeof db;

export type CartLine = { variantId: string; quantity: number };

export type QuotedLine = {
  variantId: string;
  productId: string;
  slug: string;
  productName: string;
  variantName: string;
  sku: string;
  image: string | null;
  unitPrice: number;
  unitCost: number;
  quantity: number;
  /** Cantidad pedida originalmente, si hubo que reducirla por stock */
  requested: number;
  stock: number;
  total: number;
};

export type ShippingQuote = { price: number; estimatedDays: string; freeFrom: number | null; isFree: boolean };

export type CouponResult =
  | { ok: true; code: string; id: string; type: CouponType; discount: number; freeShipping: boolean; label: string }
  | { ok: false; code: string; error: string };

/** Valida líneas contra la base de datos: precios y stock reales, nunca los del navegador */
export async function priceLines(lines: CartLine[], client: Db = db) {
  const merged = new Map<string, number>();
  for (const l of lines) merged.set(l.variantId, (merged.get(l.variantId) ?? 0) + l.quantity);

  const variants = await client.productVariant.findMany({
    where: { id: { in: [...merged.keys()] }, isActive: true, product: { status: ProductStatus.ACTIVE } },
    include: {
      product: {
        select: {
          id: true,
          slug: true,
          name: true,
          price: true,
          costPrice: true,
          media: { where: { type: 'IMAGE' }, orderBy: { sortOrder: 'asc' }, take: 1, select: { url: true } },
        },
      },
    },
  });

  const quoted: QuotedLine[] = [];
  const unavailable: string[] = [];
  for (const [variantId, requested] of merged) {
    const v = variants.find(x => x.id === variantId);
    if (!v || v.stock <= 0) {
      unavailable.push(variantId);
      continue;
    }
    const quantity = Math.min(requested, v.stock);
    const unitPrice = v.price ?? v.product.price;
    quoted.push({
      variantId,
      productId: v.product.id,
      slug: v.product.slug,
      productName: v.product.name,
      variantName: v.name,
      sku: v.sku,
      image: v.product.media[0]?.url ?? null,
      unitPrice,
      unitCost: v.product.costPrice ?? 0,
      quantity,
      requested,
      stock: v.stock,
      total: unitPrice * quantity,
    });
  }
  return { lines: quoted, unavailable, subtotal: quoted.reduce((s, l) => s + l.total, 0) };
}

/** Tarifa por ciudad → departamento → resto del país ('*') */
export async function quoteShipping(department: string, city: string, subtotal: number, client: Db = db) {
  const zones = await client.shippingZone.findMany({ where: { isActive: true } });
  const dep = normalizePlace(department);
  const cty = normalizePlace(city);
  const zone =
    zones.find(z => normalizePlace(z.department) === dep && z.city && normalizePlace(z.city) === cty) ??
    zones.find(z => normalizePlace(z.department) === dep && !z.city) ??
    zones.find(z => z.department === '*');
  if (!zone) return null;
  const isFree = zone.freeFrom != null && subtotal >= zone.freeFrom;
  return { price: isFree ? 0 : zone.price, estimatedDays: zone.estimatedDays, freeFrom: zone.freeFrom, isFree } satisfies ShippingQuote;
}

/** Motor de cupones: vigencia, límite de usos, subtotal mínimo y primera compra (PRD §3.4) */
export async function evaluateCoupon(
  rawCode: string,
  { subtotal, email, now = new Date() }: { subtotal: number; email?: string; now?: Date },
  client: Db = db,
): Promise<CouponResult> {
  const code = rawCode.trim().toUpperCase();
  const coupon = await client.coupon.findUnique({ where: { code } });
  const fail = (error: string): CouponResult => ({ ok: false, code, error });

  if (!coupon || !coupon.isActive) return fail('Este cupón no existe o ya no está activo');
  if (coupon.startsAt && coupon.startsAt > now) return fail('Este cupón todavía no está vigente');
  if (coupon.endsAt && coupon.endsAt < now) return fail('Este cupón ya venció');
  if (coupon.usageLimit != null && coupon.usageCount >= coupon.usageLimit) return fail('Este cupón alcanzó su límite de usos');
  if (subtotal < coupon.minSubtotal)
    return fail(`Este cupón aplica para compras desde ${new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(coupon.minSubtotal)}`);
  if (coupon.firstOrderOnly && email) {
    const previous = await client.order.count({
      where: { customer: { email: email.toLowerCase() }, status: { not: OrderStatus.CANCELLED } },
    });
    if (previous > 0) return fail('Este cupón es solo para tu primera compra');
  }

  let discount = 0;
  let label = '';
  if (coupon.type === CouponType.PERCENTAGE) {
    discount = Math.round((subtotal * Math.min(coupon.value, 100)) / 100);
    label = `${coupon.value} % de descuento`;
  } else if (coupon.type === CouponType.FIXED_AMOUNT) {
    discount = Math.min(coupon.value, subtotal);
    label = 'Descuento fijo';
  } else {
    label = 'Envío gratis';
  }
  return {
    ok: true,
    code,
    id: coupon.id,
    type: coupon.type,
    discount,
    freeShipping: coupon.type === CouponType.FREE_SHIPPING,
    label,
  };
}

export type Quote = Awaited<ReturnType<typeof buildQuote>>;

/** Cotización completa del checkout */
export async function buildQuote(
  input: { items: CartLine[]; department?: string; city?: string; couponCode?: string; email?: string },
  client: Db = db,
) {
  const priced = await priceLines(input.items, client);
  const shipping =
    input.department && input.city ? await quoteShipping(input.department, input.city, priced.subtotal, client) : null;
  const coupon = input.couponCode
    ? await evaluateCoupon(input.couponCode, { subtotal: priced.subtotal, email: input.email }, client)
    : null;

  const discount = coupon?.ok ? coupon.discount : 0;
  const shippingCost = shipping ? (coupon?.ok && coupon.freeShipping ? 0 : shipping.price) : 0;
  const total = Math.max(priced.subtotal - discount, 0) + shippingCost;

  return { ...priced, shipping, coupon, discount, shippingCost, total };
}
