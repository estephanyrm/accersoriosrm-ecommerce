import type { AcquisitionSource, ExpenseCategory, OrderStatus, PaymentMethod, PaymentStatus, Role, SalesChannel } from '@/generated/prisma/enums';

export const ORDER_STATUS: Record<OrderStatus, { label: string; tone: string }> = {
  PENDING_PAYMENT: { label: 'Pendiente de pago', tone: 'bg-amber-100 text-amber-900' },
  PAID: { label: 'Pagado', tone: 'bg-emerald-100 text-emerald-900' },
  PREPARING: { label: 'En preparación', tone: 'bg-sky-100 text-sky-900' },
  SHIPPED: { label: 'Enviado', tone: 'bg-indigo-100 text-indigo-900' },
  DELIVERED: { label: 'Entregado', tone: 'bg-rm-navy text-white' },
  CANCELLED: { label: 'Cancelado', tone: 'bg-red-100 text-red-900' },
};

/** Transiciones permitidas en el flujo de pedidos (PRD §4.3) */
export const ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING_PAYMENT: ['PAID', 'CANCELLED'],
  PAID: ['PREPARING', 'CANCELLED'],
  PREPARING: ['SHIPPED', 'CANCELLED'],
  SHIPPED: ['DELIVERED'],
  DELIVERED: [],
  CANCELLED: [],
};

export const PAYMENT_METHOD: Record<PaymentMethod, string> = {
  WOMPI: 'Wompi (en línea)',
  MERCADO_PAGO: 'Mercado Pago',
  PAYU: 'PayU',
  BANK_TRANSFER: 'Transferencia',
  NEQUI: 'Nequi',
  DAVIPLATA: 'Daviplata',
  CASH: 'Efectivo',
};

export const PAYMENT_STATUS: Record<PaymentStatus, string> = {
  PENDING: 'Pendiente',
  APPROVED: 'Aprobado',
  DECLINED: 'Rechazado',
  VOIDED: 'Anulado',
  ERROR: 'Error',
};

export const SALES_CHANNEL: Record<SalesChannel, string> = {
  WEB: 'Tienda web',
  WHATSAPP: 'WhatsApp',
  INSTAGRAM: 'Instagram',
  IN_STORE: 'Punto físico',
  FAIR: 'Feria',
};

export const ROLE: Record<Role, string> = {
  SUPER_ADMIN: 'Super administrador',
  OPERATOR: 'Operador',
  CUSTOMER: 'Cliente',
};

/** Evita redirecciones abiertas: solo rutas internas */
export const safeNext = (next: string | null | undefined, fallback: string) =>
  next && next.startsWith('/') && !next.startsWith('//') ? next : fallback;

export const EXPENSE_CATEGORY: Record<ExpenseCategory, string> = {
  INVENTORY: 'Mercancía',
  PACKAGING: 'Empaques',
  ADVERTISING: 'Publicidad',
  SHIPPING: 'Envíos',
  PAYMENT_FEES: 'Comisiones de pago',
  SOFTWARE: 'Software y herramientas',
  OTHER: 'Otros',
};

/** Canales para registrar ventas hechas por fuera de la tienda web */
export const OFFLINE_CHANNELS = ['WHATSAPP', 'INSTAGRAM', 'IN_STORE', 'FAIR'] as const satisfies readonly SalesChannel[];
/** Medios de pago de una venta por fuera de la web */
export const OFFLINE_PAYMENT_METHODS = ['CASH', 'NEQUI', 'DAVIPLATA', 'BANK_TRANSFER'] as const satisfies readonly PaymentMethod[];

/** Cómo llegó cada clienta */
export const ACQUISITION_SOURCE: Record<AcquisitionSource, string> = {
  WEB_CHECKOUT: 'Compra en la web',
  NEWSLETTER: 'Newsletter',
  ASSISTED_SALE: 'Venta en persona',
  WHATSAPP: 'WhatsApp',
  INSTAGRAM: 'Instagram',
  FAIR: 'Feria',
};

/** Roles del equipo y lo que puede hacer cada uno */
export const TEAM_ROLE_INFO = {
  OPERATOR: { title: 'Operador', hint: 'Pedidos, productos, inventario, clientas, envíos y portada. No ve finanzas, egresos, cupones ni equipo.' },
  SUPER_ADMIN: { title: 'Administradora', hint: 'Acceso completo, incluidas las finanzas y el equipo.' },
} as const;
