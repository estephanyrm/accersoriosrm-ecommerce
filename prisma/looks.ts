/**
 * Carga los 3 looks de fábrica ("Compra el look") en la base de datos para poder editarlos desde
 * el panel (Looks). Solo actúa si todavía no hay ningún look; las piezas que no existan se omiten.
 *
 *   npx tsx prisma/looks.ts
 */
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';
import { DEFAULT_LOOKS } from '../src/lib/default-looks';

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

async function main() {
  const existing = await db.shopLook.count();
  if (existing) {
    console.log(`Ya hay ${existing} look(s) en la base de datos: no se cambia nada.`);
    return;
  }
  for (const [sortOrder, look] of DEFAULT_LOOKS.entries()) {
    const products = await db.product.findMany({ where: { slug: { in: look.products } }, select: { id: true, slug: true } });
    const ids = look.products.flatMap(slug => products.find(p => p.slug === slug)?.id ?? []);
    const missing = look.products.filter(slug => !products.some(p => p.slug === slug));
    await db.shopLook.create({
      data: {
        imageUrl: look.image,
        alt: look.alt,
        sortOrder,
        isActive: true,
        products: { create: ids.map((productId, i) => ({ productId, sortOrder: i })) },
      },
    });
    console.log(`Look ${sortOrder + 1}: ${ids.length} pieza(s)${missing.length ? ` · no existen: ${missing.join(', ')}` : ''}`);
  }
}

main()
  .catch(error => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
