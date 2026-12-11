/**
 * Datos de la tienda usados en el checkout y en los correos.
 * ⚠️ POR CONFIGURAR: reemplaza los valores marcados antes de salir a producción.
 */
export const STORE = {
  name: 'Accesorios RM',
  city: 'Pereira, Risaralda',
  /** WhatsApp de atención, formato internacional sin "+" (POR CONFIGURAR) */
  whatsapp: '570000000000',
  /** Horas que se reserva el inventario de un pedido sin pagar antes de cancelarlo */
  unpaidOrderHours: 24,
};

/** Instrucciones de pago manual (transferencia / billeteras). POR CONFIGURAR con los datos reales. */
export const MANUAL_PAYMENT_INSTRUCTIONS = {
  BANK_TRANSFER: {
    label: 'Transferencia bancaria',
    lines: ['Banco: POR CONFIGURAR', 'Cuenta de ahorros: POR CONFIGURAR', 'Titular: POR CONFIGURAR', 'C.C./NIT: POR CONFIGURAR'],
  },
  NEQUI: {
    label: 'Nequi',
    lines: ['Número Nequi: POR CONFIGURAR', 'Titular: POR CONFIGURAR'],
  },
  DAVIPLATA: {
    label: 'Daviplata',
    lines: ['Número Daviplata: POR CONFIGURAR', 'Titular: POR CONFIGURAR'],
  },
} as const;

export type ManualPaymentMethod = keyof typeof MANUAL_PAYMENT_INSTRUCTIONS;
