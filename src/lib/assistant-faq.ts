import { STORE, STORE_FAQ, STORE_LEGAL } from '@/config/store';
import { formatCOP } from '@/lib/format';

/**
 * Asistente de la tienda sin IA: temas frecuentes, palabras que los activan y respuestas
 * armadas con los datos de config/store.ts. Enlaces: [texto](/ruta) o [texto](whatsapp).
 */

export type TopicId =
  | 'regalo'
  | 'envios'
  | 'pagos'
  | 'cuidados'
  | 'materiales'
  | 'tallas'
  | 'cambios'
  | 'pedido'
  | 'mayor'
  | 'contacto'
  | 'persona';

export type ChipAction =
  | { type: 'topic'; id: TopicId }
  | { type: 'gift'; min?: number; max?: number; label: string };

export type Chip = { label: string; action: ChipAction };

export type Topic = {
  id: TopicId;
  /** Texto del botón */
  label: string;
  /** Raíces sin tildes; cada coincidencia suma un punto */
  keywords: string[];
  answer: string;
  /** El chat muestra el formulario para cotizar envío */
  shippingForm?: boolean;
  chips?: Chip[];
};

const WHATSAPP = '[Escríbenos por WhatsApp](whatsapp)';

const sentence = (value: string) => (value && !/[.!?]$/.test(value) ? `${value}.` : value);

const materialsAnswer = () => {
  const known = [STORE_FAQ.baseMaterial, STORE_FAQ.tarnish, STORE_FAQ.water, STORE_FAQ.hypoallergenic].filter(Boolean).map(sentence);
  return known.length
    ? `${known.join(' ')} El material de cada pieza también aparece en su ficha. Si tienes otra duda, ${WHATSAPP.replace('Escríbenos', 'escríbenos')}.`
    : `El material de cada pieza aparece en su ficha, junto a la descripción. Para dudas puntuales, como si se oxida, si se puede mojar o si es apta para piel sensible, ${WHATSAPP.replace('Escríbenos', 'escríbenos')} y te respondemos.`;
};

export const GIFT_CHIPS: Chip[] = [
  { label: `Hasta ${formatCOP(30000)}`, action: { type: 'gift', max: 30000, label: `hasta ${formatCOP(30000)}` } },
  {
    label: `${formatCOP(30000)} a ${formatCOP(60000)}`,
    action: { type: 'gift', min: 30000, max: 60000, label: `entre ${formatCOP(30000)} y ${formatCOP(60000)}` },
  },
  { label: `Más de ${formatCOP(60000)}`, action: { type: 'gift', min: 60000, label: `desde ${formatCOP(60000)}` } },
];

export const TOPICS: Topic[] = [
  {
    id: 'regalo',
    label: 'Ideas para regalar',
    keywords: ['regal', 'obsequi', 'detalle', 'cumplea', 'aniversario', 'recomien', 'sugier', 'idea', 'novia', 'mama', 'amiga'],
    answer: '¡Con gusto te ayudo a elegir! ¿Cuánto quieres invertir?',
    chips: GIFT_CHIPS,
  },
  {
    id: 'envios',
    label: 'Envíos',
    keywords: ['envio', 'enviar', 'envian', 'domicilio', 'llega', 'demora', 'tarda', 'entrega', 'ciudad', 'despach', 'transportadora', 'flete'],
    answer: `Enviamos a toda Colombia. Tiempos de referencia: ${STORE.deliveryTimes} El costo depende de tu ciudad; elígela aquí abajo y te lo digo.`,
    shippingForm: true,
  },
  {
    id: 'pagos',
    label: 'Medios de pago',
    keywords: ['pago', 'pagar', 'tarjeta', 'nequi', 'daviplata', 'pse', 'transferencia', 'efectivo', 'contraentrega', 'credito', 'debito', 'bancolombia', 'consign'],
    answer: `Puedes pagar en línea con Wompi (tarjeta crédito o débito, PSE, Nequi, Bancolombia y más) o por transferencia bancaria, Nequi o Daviplata, subiendo el comprobante después de la compra. Si pagas por transferencia, guardamos tu pedido ${STORE.unpaidOrderHours} horas mientras llega el pago.`,
  },
  {
    id: 'cuidados',
    label: 'Cuidados',
    keywords: ['cuid', 'limpi', 'guard', 'mantener', 'mantenimiento', 'durar', 'duracion'],
    answer: `${sentence(STORE_FAQ.care)} Así tus piezas conservan su brillo por más tiempo.`,
  },
  {
    id: 'materiales',
    label: 'Materiales',
    keywords: ['material', 'oxid', 'negro', 'pone verde', 'color', 'mojar', 'agua', 'ducha', 'piscina', 'alerg', 'sensible', 'acero', 'oro', 'plata', 'bano', 'chapa', 'calidad', 'destin', 'pierde'],
    answer: materialsAnswer(),
  },
  {
    id: 'tallas',
    label: 'Tallas',
    keywords: ['talla', 'medida', 'medir', 'tamano', 'ajustable', 'muneca', 'dedo'],
    answer: `Anillos: ${sentence(STORE_FAQ.ringSizes)}\n\nPulseras: ${sentence(STORE_FAQ.braceletSizes)}\n\nEn la ficha de cada pieza verás las tallas disponibles.`,
  },
  {
    id: 'cambios',
    label: 'Cambios y garantías',
    keywords: ['cambio', 'cambiar', 'devol', 'devolv', 'garantia', 'reembols', 'retract', 'defecto', 'dano', 'danad', 'roto', 'rompi', 'reclamo'],
    answer: `Si tu pieza tiene un defecto de fabricación, tiene garantía legal: la reparamos, la cambiamos o te devolvemos el dinero según el caso. También puedes retractarte dentro de los 5 días hábiles después de recibirla, si está sin usar y con su empaque. Lee el detalle en [Cambios y garantías](/legal/cambios-y-devoluciones) y, para iniciar un caso, ${WHATSAPP.replace('Escríbenos', 'escríbenos')} con tu número de pedido y fotos.`,
  },
  {
    id: 'pedido',
    label: 'Mi pedido',
    keywords: ['pedido', 'orden', 'rastre', 'guia', 'seguimiento', 'estado', 'no ha llegado', 'cuando llega', 'comprobante'],
    answer: `Puedes ver el estado de tu pedido con el enlace del correo de confirmación. Si tienes cuenta, también está en [Mi cuenta](/cuenta). Si necesitas ayuda, ${WHATSAPP.replace('Escríbenos', 'escríbenos')} con tu número de pedido (RM-...).`,
  },
  {
    id: 'mayor',
    label: 'Al por mayor',
    keywords: ['mayor', 'mayorista', 'revend', 'cantidad', 'docena', 'personaliz', 'grabad', 'nombre propio'],
    answer: STORE_FAQ.wholesale
      ? `${sentence(STORE_FAQ.wholesale)} ${WHATSAPP} para cotizar.`
      : `Para pedidos al por mayor o piezas personalizadas, ${WHATSAPP.replace('Escríbenos', 'escríbenos')} y te cotizamos.`,
  },
  {
    id: 'contacto',
    label: 'Contacto',
    keywords: ['donde estan', 'ubica', 'direccion', 'tienda fisica', 'local', 'telefono', 'correo', 'contacto', 'instagram', 'horario'],
    answer: `Somos de ${STORE_LEGAL.address} y vendemos en línea a todo el país. Escríbenos al WhatsApp ${STORE_LEGAL.phone} o al correo ${STORE_LEGAL.email}.`,
  },
  {
    id: 'persona',
    label: 'Hablar con una persona',
    keywords: ['persona', 'asesor', 'humano', 'alguien', 'hablar con', 'whatsapp', 'llamar', 'atencion'],
    answer: `Claro, ${WHATSAPP.replace('Escríbenos', 'escríbenos')} y te atendemos personalmente.`,
  },
];

/** Temas que se ofrecen como botones al empezar y cuando no se entiende la pregunta */
export const MAIN_CHIPS: Chip[] = (['regalo', 'envios', 'pagos', 'materiales', 'tallas', 'cambios', 'pedido', 'persona'] as const).map(id => ({
  label: TOPICS.find(t => t.id === id)!.label,
  action: { type: 'topic', id },
}));

export const GREETING =
  'Hola, soy la asistente de Accesorios RM. Elige un tema o escribe tu pregunta: te ayudo con piezas para regalar, envíos, pagos, tallas y más.';

export const FALLBACK = `No estoy segura de haberte entendido. Elige uno de estos temas o ${WHATSAPP.replace('Escríbenos', 'escríbenos')} y te atendemos.`;

export const normalizeText = (value: string) =>
  value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

const GREETINGS = /^(hola|holi|buen[oa]s?( dias| tardes| noches)?|hey|que tal|saludos)[\s!.,]*$/;
const THANKS = /^(gracias|muchas gracias|mil gracias|ok|listo|perfecto|vale|genial)[\s!.,]*$/;

export type Reply =
  | { kind: 'topic'; topic: Topic }
  | { kind: 'greeting' }
  | { kind: 'thanks' }
  | { kind: 'unknown' };

/** Elige el tema con más coincidencias; sin coincidencias, el chat intenta buscar piezas */
export function matchQuestion(text: string): Reply {
  const q = normalizeText(text).trim();
  if (GREETINGS.test(q)) return { kind: 'greeting' };
  if (THANKS.test(q)) return { kind: 'thanks' };

  let best: Topic | null = null;
  let bestScore = 0;
  for (const topic of TOPICS) {
    const score = topic.keywords.reduce((sum, k) => sum + (q.includes(k) ? 1 : 0), 0);
    if (score > bestScore) {
      best = topic;
      bestScore = score;
    }
  }
  return best ? { kind: 'topic', topic: best } : { kind: 'unknown' };
}
