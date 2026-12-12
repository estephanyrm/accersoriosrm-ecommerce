/**
 * Carga el catálogo real de Accesorios RM como BORRADORES (sin precio ni stock).
 * Precio, cantidades y publicación se completan desde el panel.
 *
 *   npx tsx prisma/catalogo-real.ts                  → crea/actualiza los productos reales
 *   npx tsx prisma/catalogo-real.ts --ocultar-ejemplos → además archiva los productos de ejemplo del seed
 *   npx tsx prisma/catalogo-real.ts --publicar-ejemplo → publica con precio/stock de EJEMPLO los que aún no tienen precio
 *
 * Es seguro volver a correrlo: en productos que ya existen solo actualiza textos y fotos,
 * nunca el precio, el estado ni el stock.
 */
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { MetalFinish, ProductStatus, PrismaClient } from '../src/generated/prisma/client';

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

type RealProduct = {
  slug: string;
  sku: string;
  name: string;
  category: 'anillos' | 'aretes' | 'collares' | 'earcuffs' | 'pulseras';
  description: string;
  finish: MetalFinish;
  material?: string;
  features: string[];
  images: number; // cantidad de fotos en public/img/productos/<slug>/N.jpg
  /** Datos de EJEMPLO para publicar mientras se cargan los reales desde el panel. */
  example: { price: number; compareAtPrice?: number; stock: number; bestSeller?: boolean; onSale?: boolean };
};

const PRODUCTS: RealProduct[] = [
  {
    slug: 'pulsera-roja-balines-dorados',
    sku: 'RM-PUL-ROJA',
    name: 'Pulsera Roja con Balines Dorados',
    category: 'pulseras',
    description: 'Pulsera tejida en hilo rojo con cuentas rojas y balines dorados. Cierre ajustable para que se acomode a tu muñeca.',
    finish: MetalFinish.DORADO,
    material: 'Hilo, cuentas y balines dorados',
    features: ['Hecha a mano', 'Cierre ajustable', 'Balines dorados'],
    images: 1,
    example: { price: 22000, stock: 6, bestSeller: true },
  },
  {
    slug: 'topos-huggie-circonias',
    sku: 'RM-ARE-HUGGIE',
    name: 'Topos Huggie con Circones',
    category: 'aretes',
    description: 'Topos tipo huggie dorados, cubiertos de pequeños circones que dan brillo desde cualquier ángulo. Ideales para el día a día o una ocasión especial.',
    finish: MetalFinish.DORADO,
    material: 'Dorado con circones',
    features: ['Estilo huggie', 'Circones brillantes'],
    images: 1,
    example: { price: 32000, compareAtPrice: 38000, stock: 4, bestSeller: true, onSale: true },
  },
  {
    slug: 'aretes-flor-rosa',
    sku: 'RM-ARE-FLORROSA',
    name: 'Aretes Flor Rosa',
    category: 'aretes',
    description: 'Aretes dorados con una flor de piedras rosadas. Un detalle delicado y femenino para iluminar tu look.',
    finish: MetalFinish.DORADO,
    material: 'Dorado con piedras rosadas',
    features: ['Diseño floral', 'Piedras rosadas'],
    images: 1,
    example: { price: 25000, stock: 5 },
  },
  {
    slug: 'pulsera-medalla-personalizada',
    sku: 'RM-PUL-MEDALLA',
    name: 'Pulsera de Cadena con Medalla Personalizada',
    category: 'pulseras',
    description: 'Pulsera de cadena fina dorada con una medalla blanca que puedes personalizar con un nombre, una fecha o una palabra especial. Escríbenos el texto que quieres.',
    finish: MetalFinish.DORADO,
    material: 'Cadena dorada con medalla',
    features: ['Personalizable', 'Cadena fina', 'Medalla blanca'],
    images: 1,
    example: { price: 30000, stock: 8 },
  },
  {
    slug: 'aretes-gota-azul',
    sku: 'RM-ARE-GOTAAZUL',
    name: 'Aretes Gota Azul',
    category: 'aretes',
    description: 'Aretes largos en forma de gota con piedras azules y borde dorado. Una pieza llamativa que eleva cualquier outfit.',
    finish: MetalFinish.DORADO,
    material: 'Dorado con piedras azules',
    features: ['Forma de gota', 'Piedras azules', 'Pieza statement'],
    images: 1,
    example: { price: 35000, stock: 3, bestSeller: true },
  },
  {
    slug: 'aretes-fresa',
    sku: 'RM-ARE-FRESA',
    name: 'Aretes Fresa',
    category: 'aretes',
    description: 'Aretes en forma de fresa, en rojo esmaltado con detalles dorados. Divertidos, coquetos y perfectos para darle color a tu look.',
    finish: MetalFinish.DORADO,
    material: 'Esmaltado rojo con detalles dorados',
    features: ['Diseño de fresa', 'Color rojo'],
    images: 2,
    example: { price: 18000, compareAtPrice: 22000, stock: 6, onSale: true },
  },
  {
    slug: 'aretes-estrella-mostacilla',
    sku: 'RM-ARE-ESTRELLA',
    name: 'Aretes Estrella en Mostacilla',
    category: 'aretes',
    description: 'Aretes colgantes en forma de estrella, tejidos a mano en mostacilla negra y dorada. Combínalos con el choker y el anillo de la misma línea.',
    finish: MetalFinish.MIXTO,
    material: 'Mostacilla negra y dorada',
    features: ['Tejidos a mano', 'Forma de estrella', 'Línea negro y dorado'],
    images: 2,
    example: { price: 22000, stock: 5, bestSeller: true },
  },
  {
    slug: 'collar-choker-mostacilla',
    sku: 'RM-COL-CHOKER',
    name: 'Choker en Mostacilla Negro y Dorado',
    category: 'collares',
    description: 'Collar tipo choker en mostacilla negra con detalles dorados. Sencillo, versátil y hecho a mano.',
    finish: MetalFinish.MIXTO,
    material: 'Mostacilla negra y dorada',
    features: ['Hecho a mano', 'Estilo choker', 'Línea negro y dorado'],
    images: 2,
    example: { price: 20000, stock: 5 },
  },
  {
    slug: 'anillo-mostacilla-negro-dorado',
    sku: 'RM-ANI-MOSTACILLA',
    name: 'Anillo en Mostacilla Negro y Dorado',
    category: 'anillos',
    description: 'Anillo tejido a mano en mostacilla negra y dorada. Ligero, cómodo y perfecto para combinar con la línea negro y dorado.',
    finish: MetalFinish.MIXTO,
    material: 'Mostacilla negra y dorada',
    features: ['Tejido a mano', 'Línea negro y dorado'],
    images: 1,
    example: { price: 12000, stock: 8 },
  },
  {
    slug: 'earcuff-dorado-estrellas',
    sku: 'RM-EAR-ESTRELLAS',
    name: 'Earcuff Dorado con Estrellas',
    category: 'earcuffs',
    description: 'Earcuff dorado con estrellas caladas. Se lleva sin perforación y le da un toque moderno a tu oreja.',
    finish: MetalFinish.DORADO,
    material: 'Dorado',
    features: ['No requiere perforación', 'Estrellas caladas'],
    images: 1,
    example: { price: 16000, compareAtPrice: 20000, stock: 6, onSale: true },
  },
  {
    slug: 'pulsera-negra-balines-dije',
    sku: 'RM-PUL-NEGRADIJE',
    name: 'Pulsera Negra con Balines y Dije Dorado',
    category: 'pulseras',
    description: 'Pulsera tejida en hilo negro con balines dorados y un dije dorado al centro. Cierre ajustable.',
    finish: MetalFinish.MIXTO,
    material: 'Hilo negro, balines y dije dorados',
    features: ['Hecha a mano', 'Cierre ajustable', 'Dije dorado'],
    images: 1,
    example: { price: 22000, stock: 6 },
  },
  {
    slug: 'candongas-circonias-set',
    sku: 'RM-ARE-CANDONGAS',
    name: 'Set de 3 Candongas con Circones',
    category: 'aretes',
    description: 'Set de tres candongas doradas en diferentes tamaños, con circones incrustados. Úsalas juntas para un look de varias perforaciones o por separado.',
    finish: MetalFinish.DORADO,
    material: 'Dorado con circones',
    features: ['3 tamaños', 'Circones incrustados'],
    images: 1,
    example: { price: 38000, stock: 4 },
  },
  {
    slug: 'pulsera-letras-personalizada',
    sku: 'RM-PUL-LETRAS',
    name: 'Pulsera Personalizada con Letras',
    category: 'pulseras',
    description: 'Pulsera de cuentas negras con letras blancas que puedes personalizar con un nombre, una fecha o una palabra. Escríbenos el texto que quieres.',
    finish: MetalFinish.MIXTO,
    material: 'Cuentas negras y letras',
    features: ['Personalizable', 'Hecha a mano'],
    images: 1,
    example: { price: 20000, stock: 10 },
  },
];

/** Productos de ejemplo del seed inicial: se archivan (no se borran) con --ocultar-ejemplos. */
const SAMPLE_SLUGS = [
  'pulsera-estrella-cristal', 'pulsera-ojo-de-tigre', 'pulsera-multicolor-dije', 'pulsera-multicolor-medalla',
  'pulsera-negra-dije-dorado', 'pulsera-morada', 'brazalete-dorado-circonias', 'aretes-statement-zafiro',
  'anillo-solitario-circonia-plata', 'anillo-halo-rosa', 'aretes-corazon-azul', 'collar-capas-luna',
  'collar-perlas-clasico', 'collar-capas-medalla', 'denario-colores', 'earcuff-trenzado-dorado', 'earcuff-circonias',
];

async function main() {
  const categories = new Map((await db.category.findMany({ select: { id: true, slug: true } })).map(c => [c.slug, c.id]));
  let created = 0;
  let updated = 0;

  for (const p of PRODUCTS) {
    const categoryId = categories.get(p.category);
    if (!categoryId) throw new Error(`Falta la categoría "${p.category}"`);
    const content = {
      name: p.name,
      description: p.description,
      categoryId,
      finish: p.finish,
      material: p.material ?? null,
      features: p.features,
      isNewArrival: true,
    };
    const existing = await db.product.findUnique({ where: { slug: p.slug }, select: { id: true } });
    const product = existing
      ? await db.product.update({ where: { id: existing.id }, data: content })
      : await db.product.create({ data: { ...content, slug: p.slug, status: ProductStatus.DRAFT, price: 0 } });
    if (existing) updated++;
    else created++;

    await db.productMedia.deleteMany({ where: { productId: product.id, publicId: null, url: { startsWith: '/img/productos/' } } });
    await db.productMedia.createMany({
      data: Array.from({ length: p.images }, (_, i) => ({
        productId: product.id,
        url: `/img/productos/${p.slug}/${i + 1}.jpg`,
        alt: p.name,
        sortOrder: i,
      })),
    });

    const hasVariant = await db.productVariant.findFirst({ where: { productId: product.id }, select: { id: true } });
    if (!hasVariant) {
      await db.productVariant.create({ data: { productId: product.id, sku: p.sku, name: 'Única', stock: 0 } });
    }
  }

  let published = 0;
  if (process.argv.includes('--publicar-ejemplo')) {
    for (const p of PRODUCTS) {
      const product = await db.product.findUnique({ where: { slug: p.slug }, include: { variants: true } });
      if (!product || product.price > 0) continue; // ya tiene precio real: no se toca
      const e = p.example;
      await db.product.update({
        where: { id: product.id },
        data: {
          price: e.price,
          compareAtPrice: e.compareAtPrice ?? null,
          isBestSeller: e.bestSeller ?? false,
          isOnSale: e.onSale ?? false,
          status: ProductStatus.ACTIVE,
        },
      });
      for (const v of product.variants) if (v.stock === 0) await db.productVariant.update({ where: { id: v.id }, data: { stock: e.stock } });
      published++;
    }
  }

  let archived = 0;
  if (process.argv.includes('--ocultar-ejemplos')) {
    archived = (await db.product.updateMany({ where: { slug: { in: SAMPLE_SLUGS }, status: { not: ProductStatus.ARCHIVED } }, data: { status: ProductStatus.ARCHIVED } })).count;
  }

  console.log({ creados: created, actualizados: updated, publicadosConEjemplo: published, ejemplosOcultados: archived });
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
