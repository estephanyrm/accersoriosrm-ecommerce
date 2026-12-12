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
  /** Tiempos de entrega de referencia (también se muestran en cada producto) */
  deliveryTimes:
    'Pereira y Dosquebradas: 1 día hábil. Resto de Risaralda y Eje Cafetero: 2 a 3 días hábiles. Resto del país: 3 a 6 días hábiles.',
};

/**
 * Responsable legal de la tienda: aparece en las páginas legales.
 * ⚠️ POR CONFIGURAR antes de salir a producción.
 */
export const STORE_LEGAL = {
  /** Nombre completo de la persona titular o razón social */
  holder: 'POR CONFIGURAR',
  /** C.C. o NIT */
  documentId: 'POR CONFIGURAR',
  /** Correo de atención y de solicitudes sobre datos personales */
  email: 'POR CONFIGURAR',
  /** Dirección de notificaciones (puede ser solo ciudad si no hay local) */
  address: 'Pereira, Risaralda, Colombia',
  /** Fecha de la última actualización de los textos legales */
  updatedAt: '11 de diciembre de 2026',
};

/** Perfiles en redes sociales. Deja '' en los que no uses y no se mostrarán. (POR CONFIGURAR) */
export const SOCIAL_PROFILES = {
  instagram: 'https://www.instagram.com/accesoriosrm24/',
  facebook: '',
  tiktok: '',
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
