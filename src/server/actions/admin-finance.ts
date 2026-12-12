'use server';

import {
  AcquisitionSource,
  InventoryReason,
  OrderStatus,
  PaymentStatus,
  Role,
  type SalesChannel,
} from '@/generated/prisma/client';
import { dayStartCO, todayCO, ymdToDbDate } from '@/lib/dates';
import { SALES_CHANNEL } from '@/lib/labels';
import { toE164 } from '@/lib/validation/checkout';
import { expenseSchema, manualSaleSchema, marginSchema, type ExpenseInput, type ManualSaleInput } from '@/lib/validation/finance';
import { db } from '../db';
import { invalidateOrderProducts, newPaymentReference, newToken, orderLabel } from '../orders';
import { assertStaff } from '../session';
import { deleteStoredFiles } from '../uploads';

type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string; fieldErrors?: Record<string, string> };

const fieldErrorsOf = (issues: { path: PropertyKey[]; message: string }[]) => {
  const out: Record<string, string> = {};
  for (const issue of issues) out[issue.path.join('.')] ??= issue.message;
  return out;
};

/** Las finanzas solo las ve y edita la administradora */
const assertAdmin = () => assertStaff([Role.SUPER_ADMIN]);

// ── Egresos ────────────────────────────────────────────────────────────

export async function saveExpense(input: ExpenseInput): Promise<Result> {
  const { user } = await assertAdmin();
  const parsed = expenseSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: 'Revisa los campos marcados', fieldErrors: fieldErrorsOf(parsed.error.issues) };
  const { id, date, ...data } = parsed.data;
  const values = { ...data, date: ymdToDbDate(date), receiptPublicId: data.receiptUrl ? (data.receiptPublicId ?? null) : null };

  if (id) {
    const previous = await db.expense.findUnique({ where: { id }, select: { receiptUrl: true } });
    if (!previous) return { ok: false, error: 'El egreso ya no existe' };
    await db.expense.update({ where: { id }, data: values });
    if (previous.receiptUrl !== values.receiptUrl) await deleteStoredFiles([previous.receiptUrl]);
  } else {
    await db.expense.create({ data: { ...values, createdById: user.id } });
  }
  return { ok: true };
}

export async function deleteExpense(id: string): Promise<Result> {
  await assertAdmin();
  const expense = await db.expense.findUnique({ where: { id }, select: { receiptUrl: true } });
  if (!expense) return { ok: false, error: 'El egreso ya no existe' };
  await db.expense.delete({ where: { id } });
  await deleteStoredFiles([expense.receiptUrl]);
  return { ok: true };
}

// ── Ajustes ────────────────────────────────────────────────────────────

export async function saveDefaultMargin(value: number | string): Promise<Result> {
  await assertAdmin();
  const parsed = marginSchema.safeParse(value);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? 'Valor inválido' };
  await db.businessSettings.upsert({
    where: { id: 'default' },
    create: { id: 'default', defaultMarginPercent: parsed.data },
    update: { defaultMarginPercent: parsed.data },
  });
  return { ok: true };
}

// ── Ventas por fuera de la tienda web ─────────────────────────────────

class SaleError extends Error {}

const SOURCE: Record<SalesChannel, AcquisitionSource> = {
  WEB: AcquisitionSource.WEB_CHECKOUT,
  WHATSAPP: AcquisitionSource.WHATSAPP,
  INSTAGRAM: AcquisitionSource.INSTAGRAM,
  IN_STORE: AcquisitionSource.ASSISTED_SALE,
  FAIR: AcquisitionSource.FAIR,
};

const WALK_IN = 'Cliente sin datos';

export async function createManualSale(input: ManualSaleInput): Promise<Result<{ orderId: string; label: string }>> {
  const { user } = await assertStaff();
  const parsed = manualSaleSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: 'Revisa los campos marcados', fieldErrors: fieldErrorsOf(parsed.error.issues) };
  const sale = parsed.data;
  if (sale.date > todayCO()) return { ok: false, error: 'La fecha de la venta no puede ser futura', fieldErrors: { date: 'Fecha futura' } };

  try {
    const order = await db.$transaction(
      async tx => {
        const variantIds = [...new Set(sale.lines.map(l => l.variantId).filter(Boolean) as string[])];
        const variants = await tx.productVariant.findMany({
          where: { id: { in: variantIds } },
          include: { product: { select: { id: true, name: true, costPrice: true, media: { orderBy: { sortOrder: 'asc' }, take: 1, select: { url: true } } } } },
        });

        const lines = sale.lines.map(l => {
          if (!l.variantId) return { ...l, productId: null, variantName: null, sku: null, imageUrl: null, productName: l.name };
          const v = variants.find(x => x.id === l.variantId);
          if (!v) throw new SaleError('Una de las piezas ya no existe en el catálogo. Recarga la página.');
          return {
            ...l,
            productId: v.product.id,
            productName: v.product.name,
            variantName: v.name,
            sku: v.sku,
            imageUrl: v.product.media[0]?.url ?? null,
            unitCost: v.product.costPrice,
          };
        });

        // Descuenta el inventario sin permitir stock negativo
        for (const l of lines) {
          if (!l.variantId) continue;
          const { count } = await tx.productVariant.updateMany({
            where: { id: l.variantId, stock: { gte: l.quantity } },
            data: { stock: { decrement: l.quantity } },
          });
          if (!count) {
            const left = variants.find(v => v.id === l.variantId)?.stock ?? 0;
            throw new SaleError(`"${l.productName}" solo tiene ${left} en inventario. Ajusta la cantidad o registra la entrada en Inventario.`);
          }
        }

        const subtotal = lines.reduce((a, l) => a + l.unitPrice * l.quantity, 0);
        if (sale.discount > subtotal) throw new SaleError('El descuento no puede ser mayor que el subtotal');
        const total = subtotal - sale.discount + sale.shippingCost;

        // Cliente: por correo, luego por celular; si no hay datos, se usa un cliente genérico
        const phone = sale.customerPhone ? toE164(sale.customerPhone.replace(/[\s-]/g, '')) : null;
        const name = sale.customerName || null;
        let customer = sale.customerEmail
          ? await tx.customer.findUnique({ where: { email: sale.customerEmail } })
          : phone
            ? await tx.customer.findFirst({ where: { phone }, orderBy: { createdAt: 'asc' } })
            : await tx.customer.findFirst({ where: { fullName: WALK_IN, email: null, phone: null } });
        if (customer) {
          if ((name && !customer.fullName) || (phone && !customer.phone)) {
            customer = await tx.customer.update({
              where: { id: customer.id },
              data: { fullName: customer.fullName ?? name, phone: customer.phone ?? phone },
            });
          }
        } else {
          customer = await tx.customer.create({
            data: {
              fullName: name ?? (sale.customerEmail || phone ? null : WALK_IN),
              email: sale.customerEmail || null,
              phone,
              source: SOURCE[sale.channel],
            },
          });
        }

        const now = new Date();
        const paidAt = sale.date === todayCO(now) ? now : new Date(dayStartCO(sale.date).getTime() + 12 * 3_600_000);
        const status = sale.delivered ? OrderStatus.DELIVERED : OrderStatus.PAID;
        const note = `Venta por ${SALES_CHANNEL[sale.channel]} registrada por ${user.name}${sale.note ? ` · ${sale.note}` : ''}`;

        const created = await tx.order.create({
          data: {
            accessToken: newToken(),
            customerId: customer.id,
            channel: sale.channel,
            status,
            paymentMethod: sale.paymentMethod,
            subtotal,
            discount: sale.discount,
            shippingCost: sale.shippingCost,
            total,
            shippingName: name,
            shippingPhone: phone,
            shippingCity: sale.city,
            internalNote: sale.note,
            createdById: user.id,
            paidAt,
            deliveredAt: sale.delivered ? paidAt : null,
            createdAt: paidAt,
            items: {
              create: lines.map(l => ({
                productId: l.productId,
                variantId: l.variantId,
                productName: l.productName,
                variantName: l.variantName,
                sku: l.sku,
                imageUrl: l.imageUrl,
                unitPrice: l.unitPrice,
                unitCost: l.unitCost,
                quantity: l.quantity,
                total: l.unitPrice * l.quantity,
              })),
            },
            statusHistory: {
              create: [
                { status: OrderStatus.PAID, note, userId: user.id, createdAt: paidAt },
                ...(sale.delivered ? [{ status: OrderStatus.DELIVERED, note: 'Entregada en el momento de la venta', userId: user.id, createdAt: paidAt }] : []),
              ],
            },
          },
        });

        await tx.payment.create({
          data: {
            orderId: created.id,
            method: sale.paymentMethod,
            status: PaymentStatus.APPROVED,
            amount: total,
            reference: newPaymentReference(created.number),
          },
        });

        const stocked = lines.filter(l => l.variantId);
        if (stocked.length) {
          await tx.inventoryMovement.createMany({
            data: stocked.map(l => ({
              variantId: l.variantId!,
              quantity: -l.quantity,
              reason: InventoryReason.SALE,
              orderId: created.id,
              userId: user.id,
              note: `Venta ${SALES_CHANNEL[sale.channel]} ${orderLabel(created.number)}`,
            })),
          });
        }
        return created;
      },
      { isolationLevel: 'Serializable', timeout: 15_000 },
    );

    await invalidateOrderProducts(order.id);
    return { ok: true, orderId: order.id, label: orderLabel(order.number) };
  } catch (error) {
    if (error instanceof SaleError) return { ok: false, error: error.message };
    console.error('[manual-sale]', error);
    return { ok: false, error: 'No se pudo registrar la venta. Inténtalo de nuevo.' };
  }
}
