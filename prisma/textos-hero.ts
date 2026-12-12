/**
 * Actualiza solo los TEXTOS de los slides del hero (título, resaltado, subtítulo y botón)
 * con los de prisma/hero-slides.ts. No toca imágenes, orden ni estado.
 *
 *   npx tsx prisma/textos-hero.ts
 */
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';
import { heroSlides } from './hero-slides';

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

async function main() {
  for (const [sortOrder, s] of heroSlides.entries()) {
    const { count } = await db.heroSlide.updateMany({
      where: { sortOrder },
      data: { title: s.title, highlight: s.highlight, subtitle: s.subtitle, ctaLabel: s.ctaLabel },
    });
    console.log(`Slide ${sortOrder + 1} (${s.title} ${s.highlight}): ${count} actualizado(s)`);
  }
}

main()
  .catch(error => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
