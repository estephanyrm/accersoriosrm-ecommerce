/**
 * Datos de ejemplo para desarrollo. Idempotente: se puede ejecutar varias veces.
 * Uso: npm run db:seed
 *
 * Las fotos de pulseras vienen del Instagram de la marca (baja resolución, solo de ejemplo).
 * Los precios, costos y tarifas de envío son valores de ejemplo: ajústalos desde el panel.
 */
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import {
  CouponType,
  MetalFinish,
  PrismaClient,
  ProductStatus,
} from '../src/generated/prisma/client';

const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

const IG = '/img/instagram';
const unsplash = (id: string) => `https://images.unsplash.com/${id}?w=1200&auto=format&fit=crop&q=80`;

const DEFAULT_CARE =
  'Evita el contacto con perfumes, cremas y cloro. Guarda la pieza en su bolsita individual, lejos de la humedad. Límpiala con un paño suave y seco.';
const DEFAULT_DELIVERY =
  'Pereira y Dosquebradas: 1 día hábil. Resto de Risaralda y Eje Cafetero: 2 a 3 días hábiles. Resto del país: 3 a 6 días hábiles.';
const RING_GUIDE =
  'Mide el diámetro interno de un anillo que te quede bien. 16,5 mm = talla 6 · 17,3 mm = talla 7 · 18,1 mm = talla 8 · 18,9 mm = talla 9.';
const BRACELET_GUIDE =
  'Mide el contorno de tu muñeca con una cinta métrica y súmale 1 cm para un ajuste cómodo. Las pulseras ajustables se adaptan de 15 a 20 cm.';

const categories = [
  {
    slug: 'anillos',
    name: 'Anillos',
    description: 'Anillos ajustables, solitarios y de tendencia para combinar.',
    image: unsplash('photo-1605100804763-247f67b3557e'),
    sortOrder: 1,
  },
  {
    slug: 'aretes',
    name: 'Aretes',
    description: 'Topos, argollas y aretes statement para cada ocasión.',
    image: unsplash('photo-1635767798638-3e25273a8236'),
    sortOrder: 2,
  },
  {
    slug: 'collares',
    name: 'Collares',
    description: 'Cadenas, dijes y denarios para lucir en capas o solos.',
    image: unsplash('photo-1599643478518-a784e5dc4c8f'),
    sortOrder: 3,
  },
  {
    slug: 'earcuffs',
    name: 'Earcuffs',
    description: 'Ear cuffs sin perforación para un look moderno.',
    image: unsplash('photo-1630019852942-f89202989a59'),
    sortOrder: 4,
  },
  {
    slug: 'pulseras',
    name: 'Pulseras',
    description: 'Pulseras tejidas, con dijes, piedras naturales y brazaletes.',
    image: `${IG}/pulsera-estrella-cristal.jpg`,
    sortOrder: 5,
  },
];

type SeedVariant = {
  sku: string;
  name: string;
  size?: string;
  thickness?: string;
  color?: string;
  price?: number;
  stock: number;
  lowStockThreshold?: number;
};

type SeedProduct = {
  slug: string;
  name: string;
  category: string;
  description: string;
  finish: MetalFinish;
  material: string;
  price: number;
  compareAtPrice?: number;
  costPrice: number;
  features: string[];
  images: string[];
  sizeGuide?: string;
  isBestSeller?: boolean;
  isNewArrival?: boolean;
  isOnSale?: boolean;
  variants: SeedVariant[];
};

const products: SeedProduct[] = [
  // ── Pulseras ──
  {
    slug: 'pulsera-estrella-cristal',
    name: 'Pulsera Estrella de Cristal',
    category: 'pulseras',
    description:
      'Doble pulsera de cristales tornasolados y balines dorados con dije de estrella polar. Delicada y luminosa para el día a día.',
    finish: MetalFinish.DORADO,
    material: 'Acero inoxidable con baño en oro y cristal checo',
    price: 35000,
    costPrice: 13000,
    features: ['Hecha a mano', 'Acero inoxidable', 'Resistente al agua'],
    images: [`${IG}/pulsera-estrella-cristal.jpg`],
    sizeGuide: BRACELET_GUIDE,
    isBestSeller: true,
    isNewArrival: true,
    variants: [{ sku: 'PUL-EST-AJ', name: 'Ajustable', size: 'Ajustable', stock: 9 }],
  },
  {
    slug: 'pulsera-ojo-de-tigre',
    name: 'Pulsera Ojo de Tigre',
    category: 'pulseras',
    description:
      'Pulsera de piedra natural ojo de tigre con cierre corredizo. Asociada a la protección y la confianza.',
    finish: MetalFinish.MIXTO,
    material: 'Piedra natural ojo de tigre e hilo encerado',
    price: 32000,
    costPrice: 11000,
    features: ['Piedra natural', 'Cierre corredizo', 'Unisex'],
    images: [`${IG}/pulsera-ojo-de-tigre.jpg`],
    sizeGuide: BRACELET_GUIDE,
    isBestSeller: true,
    variants: [
      { sku: 'PUL-OJT-8MM', name: 'Balín 8 mm', thickness: '8 mm', stock: 6 },
      { sku: 'PUL-OJT-6MM', name: 'Balín 6 mm', thickness: '6 mm', price: 29000, stock: 2 },
    ],
  },
  {
    slug: 'pulsera-multicolor-dije',
    name: 'Pulsera Multicolor con Dije',
    category: 'pulseras',
    description:
      'Mostacillas de colores vibrantes con dije dorado central. Ideal para combinar con tus pulseras favoritas.',
    finish: MetalFinish.DORADO,
    material: 'Mostacilla checa y dije en acero con baño en oro',
    price: 28000,
    costPrice: 9000,
    features: ['Hecha a mano', 'Mostacilla checa', 'Baño en oro'],
    images: [`${IG}/pulsera-multicolor-dije.jpg`],
    sizeGuide: BRACELET_GUIDE,
    isNewArrival: true,
    variants: [{ sku: 'PUL-MCD-AJ', name: 'Ajustable', size: 'Ajustable', stock: 12 }],
  },
  {
    slug: 'pulsera-multicolor-medalla',
    name: 'Pulsera Multicolor Medalla',
    category: 'pulseras',
    description:
      'Set de dos pulseras de mostacilla multicolor con medalla dorada. Alegre, versátil y pensada para regalar.',
    finish: MetalFinish.DORADO,
    material: 'Mostacilla checa y medalla en acero con baño en oro',
    price: 30000,
    compareAtPrice: 36000,
    costPrice: 10000,
    features: ['Set x2', 'Hecha a mano', 'Baño en oro'],
    images: [`${IG}/pulsera-multicolor-medalla.jpg`],
    sizeGuide: BRACELET_GUIDE,
    isOnSale: true,
    variants: [{ sku: 'PUL-MCM-AJ', name: 'Ajustable', size: 'Ajustable', stock: 7 }],
  },
  {
    slug: 'pulsera-negra-dije-dorado',
    name: 'Pulsera Ónix con Dije Dorado',
    category: 'pulseras',
    description: 'Balines negros tipo ónix con dije dorado. Elegante, sobria y fácil de combinar.',
    finish: MetalFinish.MIXTO,
    material: 'Piedra ónix y dije en acero con baño en oro',
    price: 30000,
    costPrice: 10500,
    features: ['Piedra natural', 'Acero inoxidable', 'Unisex'],
    images: [`${IG}/pulsera-negra-dije-dorado.jpg`],
    sizeGuide: BRACELET_GUIDE,
    variants: [{ sku: 'PUL-ONX-AJ', name: 'Ajustable', size: 'Ajustable', stock: 5 }],
  },
  {
    slug: 'pulsera-morada',
    name: 'Pulsera Lavanda',
    category: 'pulseras',
    description: 'Pulsera de cristales lila y morado con acabado brillante. Un toque de color para tu muñeca.',
    finish: MetalFinish.PLATEADO,
    material: 'Cristal checo e hilo elástico reforzado',
    price: 25000,
    compareAtPrice: 30000,
    costPrice: 8000,
    features: ['Hecha a mano', 'Elástica', 'Cristal checo'],
    images: [`${IG}/pulsera-morada.jpg`],
    sizeGuide: BRACELET_GUIDE,
    isOnSale: true,
    variants: [{ sku: 'PUL-LAV-UN', name: 'Talla única', size: 'Talla única', stock: 1, lowStockThreshold: 2 }],
  },
  {
    slug: 'brazalete-dorado-circonias',
    name: 'Brazalete Dorado con Circonias',
    category: 'pulseras',
    description: 'Brazalete rígido con línea de circonias. Un clásico que eleva cualquier look.',
    finish: MetalFinish.DORADO,
    material: 'Acero inoxidable con baño en oro 18k y circonias',
    price: 45000,
    costPrice: 18000,
    features: ['Acero inoxidable', 'Baño en oro 18k', 'Resistente al agua'],
    images: [`${IG}/brazalete-dorado.jpg`],
    sizeGuide: BRACELET_GUIDE,
    isBestSeller: true,
    variants: [{ sku: 'BRA-DOR-UN', name: 'Talla única', size: 'Talla única', stock: 4 }],
  },
  {
    slug: 'pulsera-macrame-bano-de-oro',
    name: 'Pulsera Macramé Baño de Oro',
    category: 'pulseras',
    description: 'Pulsera tejida en hilo macramé con balines bañados en oro de 24k.',
    finish: MetalFinish.DORADO,
    material: 'Hilo macramé y balines con baño en oro 24k',
    price: 27000,
    costPrice: 9000,
    features: ['Hecha a mano', 'Tejido macramé', 'Baño en oro 24k'],
    images: [unsplash('photo-1611591475140-be3872148081')],
    sizeGuide: BRACELET_GUIDE,
    variants: [{ sku: 'PUL-MAC-AJ', name: 'Ajustable', size: 'Ajustable', stock: 10 }],
  },
  {
    slug: 'pulsera-perlas-barrocas',
    name: 'Pulsera Perlas Barrocas',
    category: 'pulseras',
    description: 'Perlas cultivadas de agua dulce con insumos gold filled. Romántica y atemporal.',
    finish: MetalFinish.DORADO,
    material: 'Perlas de agua dulce y gold filled 14k',
    price: 52000,
    costPrice: 22000,
    features: ['Perlas naturales', 'Gold filled 14k', 'Hecha a mano'],
    images: [unsplash('photo-1535632066927-ab7c9ab60908')],
    sizeGuide: BRACELET_GUIDE,
    isNewArrival: true,
    variants: [
      { sku: 'PUL-PER-16', name: '16 cm', size: '16 cm', stock: 3 },
      { sku: 'PUL-PER-18', name: '18 cm', size: '18 cm', stock: 4 },
    ],
  },
  // ── Anillos ──
  {
    slug: 'anillo-solitario-circonia-plata',
    name: 'Anillo Solitario Circonia',
    category: 'anillos',
    description: 'Anillo solitario con circonia engastada. Brillo clásico para ocasiones especiales.',
    finish: MetalFinish.PLATEADO,
    material: 'Plata ley 925 y circonia cúbica',
    price: 58000,
    costPrice: 24000,
    features: ['Plata 925', 'Circonia cúbica', 'Hipoalergénico'],
    images: [unsplash('photo-1605100804763-247f67b3557e')],
    sizeGuide: RING_GUIDE,
    isBestSeller: true,
    variants: [
      { sku: 'ANI-SOL-6', name: 'Talla 6', size: '6', stock: 3 },
      { sku: 'ANI-SOL-7', name: 'Talla 7', size: '7', stock: 5 },
      { sku: 'ANI-SOL-8', name: 'Talla 8', size: '8', stock: 0 },
    ],
  },
  {
    slug: 'anillo-alambrismo-cuarzo-verde',
    name: 'Anillo Alambrismo Cuarzo Verde',
    category: 'anillos',
    description: 'Anillo artesanal en alambre chapado en oro envuelto a mano con cuarzo verde natural.',
    finish: MetalFinish.DORADO,
    material: 'Alambre de latón chapado en oro y cuarzo natural',
    price: 34000,
    costPrice: 12000,
    features: ['Hecho a mano', 'Piedra natural', 'Ajustable'],
    images: [unsplash('photo-1603561591411-07134e71a2a9')],
    sizeGuide: RING_GUIDE,
    isNewArrival: true,
    variants: [{ sku: 'ANI-CUA-AJ', name: 'Ajustable', size: 'Ajustable', stock: 6 }],
  },
  // ── Aretes ──
  {
    slug: 'aretes-arracadas-geometricas',
    name: 'Aretes Arracadas Geométricas',
    category: 'aretes',
    description: 'Argollas geométricas en acero inoxidable con baño de oro 18k. Livianas y cómodas.',
    finish: MetalFinish.DORADO,
    material: 'Acero inoxidable con baño en oro 18k',
    price: 29000,
    costPrice: 10000,
    features: ['Acero inoxidable', 'Baño en oro 18k', 'Resistente al agua'],
    images: [unsplash('photo-1635767798638-3e25273a8236')],
    isBestSeller: true,
    variants: [
      { sku: 'ARE-GEO-20', name: '20 mm', size: '20 mm', stock: 8 },
      { sku: 'ARE-GEO-25', name: '25 mm', size: '25 mm', price: 32000, stock: 6 },
    ],
  },
  {
    slug: 'aretes-botanicos-de-arcilla',
    name: 'Aretes Botánicos de Arcilla',
    category: 'aretes',
    description: 'Aretes modelados a mano en arcilla polimérica ultraliviana con postes hipoalergénicos.',
    finish: MetalFinish.DORADO,
    material: 'Arcilla polimérica y postes de acero',
    price: 24000,
    compareAtPrice: 30000,
    costPrice: 8000,
    features: ['Hechos a mano', 'Ultralivianos', 'Hipoalergénicos'],
    images: [unsplash('photo-1630019852942-f89202989a59')],
    isOnSale: true,
    variants: [{ sku: 'ARE-BOT-UN', name: 'Medianos', size: 'Medianos', stock: 11 }],
  },
  // ── Collares ──
  {
    slug: 'collar-tejido-miyuki-sol',
    name: 'Collar Tejido Miyuki Sol',
    category: 'collares',
    description: 'Collar elaborado 100 % a mano con mostacilla Miyuki y cierre de acero inoxidable.',
    finish: MetalFinish.DORADO,
    material: 'Mostacilla Miyuki y acero inoxidable',
    price: 48000,
    costPrice: 18000,
    features: ['Hecho a mano', 'Mostacilla Miyuki', 'Cierre de acero'],
    images: [unsplash('photo-1599643478518-a784e5dc4c8f')],
    isNewArrival: true,
    variants: [{ sku: 'COL-MIY-UN', name: 'Talla única', size: '42 cm', stock: 5 }],
  },
  {
    slug: 'collar-cadena-eslabones-dorada',
    name: 'Collar Cadena Eslabones',
    category: 'collares',
    description: 'Cadena de eslabones tipo grumet en acero titanio con baño en oro por PVD.',
    finish: MetalFinish.DORADO,
    material: 'Acero titanio con baño en oro PVD',
    price: 42000,
    costPrice: 15000,
    features: ['Acero titanio', 'Baño PVD', 'Resistente al agua'],
    images: [unsplash('photo-1515562141207-7a88fb7ce338')],
    isBestSeller: true,
    variants: [
      { sku: 'COL-ESL-40', name: '40 cm', size: '40 cm', stock: 7 },
      { sku: 'COL-ESL-45', name: '45 cm', size: '45 cm', stock: 9 },
    ],
  },
  {
    slug: 'denario-colores',
    name: 'Denario de Colores',
    category: 'collares',
    description: 'Denario tejido con cristales de colores, medalla y cruz. Un detalle con significado.',
    finish: MetalFinish.DORADO,
    material: 'Cristal checo, medalla y cruz con baño en oro',
    price: 38000,
    costPrice: 14000,
    features: ['Hecho a mano', 'Cristal checo', 'Ideal para regalar'],
    images: [`${IG}/denarios-colores.jpg`],
    variants: [
      { sku: 'DEN-MUL-UN', name: 'Multicolor', color: 'Multicolor', stock: 3 },
      { sku: 'DEN-CRI-UN', name: 'Cristal', color: 'Cristal', stock: 2 },
    ],
  },
  // ── Earcuffs ──
  {
    slug: 'earcuff-trenzado-dorado',
    name: 'Earcuff Trenzado Dorado',
    category: 'earcuffs',
    description: 'Earcuff trenzado sin perforación. Se ajusta suavemente al cartílago.',
    finish: MetalFinish.DORADO,
    material: 'Acero inoxidable con baño en oro',
    price: 22000,
    costPrice: 7000,
    features: ['Sin perforación', 'Acero inoxidable', 'Ajustable'],
    images: [unsplash('photo-1630019852942-f89202989a59')],
    isNewArrival: true,
    variants: [{ sku: 'EAR-TRE-DOR', name: 'Dorado', color: 'Dorado', stock: 10 }],
  },
  {
    slug: 'earcuff-circonias',
    name: 'Earcuff con Circonias',
    category: 'earcuffs',
    description: 'Earcuff con línea de circonias para un brillo sutil sin perforar la oreja.',
    finish: MetalFinish.PLATEADO,
    material: 'Acero inoxidable y circonias',
    price: 26000,
    costPrice: 9000,
    features: ['Sin perforación', 'Circonias', 'Hipoalergénico'],
    images: [unsplash('photo-1635767798638-3e25273a8236')],
    variants: [
      { sku: 'EAR-CIR-PLA', name: 'Plateado', color: 'Plateado', stock: 6 },
      { sku: 'EAR-CIR-ORS', name: 'Oro rosa', color: 'Oro rosa', stock: 4 },
    ],
  },
];

const heroSlides = [
  {
    title: 'Brillo',
    highlight: 'natural',
    subtitle: 'Nuestra nueva línea de accesorios inspirada en la naturaleza.',
    ctaLabel: 'Ver colección',
    ctaHref: '/collares',
    mediaUrl: '/img/hero/brillo-natural.webp',
  },
  {
    title: 'Haz una declaración',
    highlight: 'de estilo',
    subtitle: 'Piezas únicas y llamativas para destacar.',
    ctaLabel: 'Explorar anillos',
    ctaHref: '/anillos',
    mediaUrl: '/img/hero/declaracion-de-estilo.webp',
  },
  {
    title: 'Detalles que',
    highlight: 'hablan de ti',
    subtitle: 'Descubre nuestra nueva colección de accesorios para cada estilo.',
    ctaLabel: 'Descubrir pulseras',
    ctaHref: '/pulseras',
    mediaUrl: '/img/hero/detalles-que-hablan.webp',
  },
  {
    title: 'Minimalismo',
    highlight: 'y elegancia',
    subtitle: 'Joyas discretas para el día a día.',
    ctaLabel: 'Comprar ahora',
    ctaHref: '/aretes',
    mediaUrl: '/img/hero/minimalismo.webp',
  },
];

/** '*' en departamento = resto del país (tarifa por defecto) */
const shippingZones = [
  { department: 'Risaralda', city: 'Pereira', price: 6000, estimatedDays: '1 día hábil', freeFrom: 100000 },
  { department: 'Risaralda', city: 'Dosquebradas', price: 8000, estimatedDays: '1 día hábil', freeFrom: 100000 },
  { department: 'Risaralda', city: null, price: 12000, estimatedDays: '2 a 3 días hábiles', freeFrom: 150000 },
  { department: 'Caldas', city: null, price: 14000, estimatedDays: '2 a 3 días hábiles', freeFrom: 150000 },
  { department: 'Quindío', city: null, price: 14000, estimatedDays: '2 a 3 días hábiles', freeFrom: 150000 },
  { department: '*', city: null, price: 18000, estimatedDays: '3 a 6 días hábiles', freeFrom: 200000 },
];

const coupons = [
  {
    code: 'BIENVENIDA10',
    description: '10 % en tu primera compra (suscripción al newsletter)',
    type: CouponType.PERCENTAGE,
    value: 10,
    firstOrderOnly: true,
  },
  {
    code: 'ENVIOGRATIS',
    description: 'Envío gratis en compras desde $100.000',
    type: CouponType.FREE_SHIPPING,
    value: 0,
    minSubtotal: 100000,
  },
  {
    code: 'RM5000',
    description: '$5.000 de descuento en compras desde $60.000',
    type: CouponType.FIXED_AMOUNT,
    value: 5000,
    minSubtotal: 60000,
    usageLimit: 100,
  },
];

async function main() {
  const categoryIds = new Map<string, string>();
  for (const c of categories) {
    const row = await db.category.upsert({ where: { slug: c.slug }, update: c, create: c });
    categoryIds.set(c.slug, row.id);
  }

  for (const p of products) {
    const { variants, images, category, ...data } = p;
    const productData = {
      ...data,
      categoryId: categoryIds.get(category)!,
      status: ProductStatus.ACTIVE,
      careInstructions: DEFAULT_CARE,
      deliveryInfo: DEFAULT_DELIVERY,
      seoTitle: data.name,
      seoDescription: data.description.slice(0, 155),
    };
    const product = await db.product.upsert({
      where: { slug: p.slug },
      update: productData,
      create: productData,
    });

    await db.productMedia.deleteMany({ where: { productId: product.id } });
    await db.productMedia.createMany({
      data: images.map((url, i) => ({ productId: product.id, url, alt: p.name, sortOrder: i })),
    });

    for (const [i, v] of variants.entries()) {
      const variantData = { ...v, productId: product.id, sortOrder: i };
      await db.productVariant.upsert({ where: { sku: v.sku }, update: variantData, create: variantData });
    }
  }

  await db.heroSlide.deleteMany();
  await db.heroSlide.createMany({ data: heroSlides.map((s, i) => ({ ...s, sortOrder: i })) });

  for (const z of shippingZones) {
    const existing = await db.shippingZone.findFirst({ where: { department: z.department, city: z.city } });
    if (existing) await db.shippingZone.update({ where: { id: existing.id }, data: z });
    else await db.shippingZone.create({ data: z });
  }

  for (const c of coupons) {
    await db.coupon.upsert({ where: { code: c.code }, update: c, create: c });
  }

  const counts = {
    categorías: await db.category.count(),
    productos: await db.product.count(),
    variantes: await db.productVariant.count(),
    slides: await db.heroSlide.count(),
    zonasEnvío: await db.shippingZone.count(),
    cupones: await db.coupon.count(),
  };
  console.log('Seed completado:', counts);
}

main()
  .catch(error => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
