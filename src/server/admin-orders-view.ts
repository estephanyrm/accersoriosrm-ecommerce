import 'server-only';
import { OrderStatus, type Prisma } from '@/generated/prisma/client';

/** Pagados que falta preparar o enviar */
export const ORDERS_TO_FULFIL = { status: { in: [OrderStatus.PAID, OrderStatus.PREPARING] } } satisfies Prisma.OrderWhereInput;

/** Con comprobante subido, esperando que el equipo confirme el pago */
export const ORDERS_WITH_RECEIPT = { status: OrderStatus.PENDING_PAYMENT, paymentProofUrl: { not: null } } satisfies Prisma.OrderWhereInput;
