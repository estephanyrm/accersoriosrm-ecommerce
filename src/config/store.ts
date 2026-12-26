/**
 * Datos de la tienda usados en el checkout y en los correos.
 * ⚠️ POR CONFIGURAR: reemplaza los valores marcados antes de salir a producción.
 */
export const STORE = {
  name: 'Accesorios RM',
  city: 'Pereira, Risaralda',
  /** WhatsApp de atención, formato internacional sin "+" */
  whatsapp: '573002443080',
  /** Horas que se reserva el inventario de un pedido sin pagar antes de cancelarlo */
  unpaidOrderHours: 24,
  /** Tiempos de entrega de referencia (también se muestran en cada producto) */
  deliveryTimes:
    'Pereira y Dosquebradas: 1 día hábil. Resto de Risaralda y Eje Cafetero: 2 a 3 días hábiles. Resto del país: 3 a 6 días hábiles.',
};

/**
 * Responsable legal de la tienda: aparece en las páginas legales.
 * Falta el documento (C.C. o NIT) del responsable.
 */
export const STORE_LEGAL = {
  /** Nombre completo de la persona titular o razón social */
  holder: 'Sharon Andrea Ruales',
  /** C.C. o NIT (Ley 1480, art. 50). Vacío = no se muestra. */
  documentId: '',
  /** Correo de atención y de solicitudes sobre datos personales */
  email: 'accesoriosrm24@gmail.com',
  /** Teléfono de contacto, como se muestra al público */
  phone: '300 244 3080',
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

/**
 * Instrucciones de pago manual (transferencia / billeteras). Solo se ofrecen en el checkout los que
 * tienen enabled: true. Para activar la transferencia, llena sus datos y pon enabled: true.
 */
export const MANUAL_PAYMENT_INSTRUCTIONS = {
  BANK_TRANSFER: {
    label: 'Transferencia bancaria',
    enabled: false,
    lines: ['Banco: POR CONFIGURAR', 'Cuenta de ahorros: POR CONFIGURAR', 'Titular: POR CONFIGURAR', 'C.C./NIT: POR CONFIGURAR'],
  },
  NEQUI: {
    label: 'Nequi',
    enabled: true,
    lines: ['Número Nequi: 317 666 8150'],
  },
  DAVIPLATA: {
    label: 'Daviplata',
    enabled: true,
    lines: ['Número Daviplata: 300 244 3080'],
  },
} as const;

export type ManualPaymentMethod = keyof typeof MANUAL_PAYMENT_INSTRUCTIONS;

/**
 * Datos que usa el asistente con IA para responder. Lo que esté vacío ('') el asistente
 * no lo afirma: le sugiere a la clienta escribir por WhatsApp. POR CONFIGURAR.
 */
export const STORE_FAQ = {
  /** Material base de las piezas doradas, p. ej. 'Acero inoxidable 316L con baño en oro de 18k' */
  baseMaterial: '',
  /** Si se oxidan o cambian de color con el uso, y en qué condiciones */
  tarnish: 'Nuestras piezas no se oxidan.',
  /** Si se pueden mojar (ducha, piscina, mar) */
  water: '',
  /** Si son hipoalergénicas / aptas para piel sensible */
  hypoallergenic: 'Son antialérgicas.',
  /** Cuidado general de las piezas */
  care: 'Evita el contacto con perfumes, cremas y cloro. Guarda cada pieza en su bolsita individual, lejos de la humedad. Límpiala con un paño suave y seco.',
  /** Guías de tallas */
  ringSizes:
    'Mide el diámetro interno de un anillo que te quede bien. 16,5 mm = talla 6 · 17,3 mm = talla 7 · 18,1 mm = talla 8 · 18,9 mm = talla 9.',
  braceletSizes:
    'Mide el contorno de tu muñeca con una cinta métrica y súmale 1 cm para un ajuste cómodo. Las pulseras ajustables se adaptan de 15 a 20 cm.',
  /** Empaque y regalos */
  packaging: '',
  /** Venta al por mayor */
  wholesale: '',
};
