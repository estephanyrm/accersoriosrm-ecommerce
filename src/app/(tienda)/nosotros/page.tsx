import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { FaInstagram } from 'react-icons/fa6';
import { Reveal } from '@/components/motion/Reveal';
import { buttonVariants } from '@/components/ui/button';
import { INSTAGRAM_URL } from '@/constants/links';
import { cn } from '@/lib/utils';

export const metadata: Metadata = {
  title: 'Sobre nosotros',
  description:
    'Accesorios RM es un emprendimiento familiar de Pereira que crea tobilleras, aretes, pulseras y collares hechos a mano.',
};

const PHOTOS_DIR = path.join(process.cwd(), 'public/img/nosotros');

/** Foto principal: la de la familia si se sube a public/img/nosotros/familia.jpg; si no, la del stand en feria. */
const mainPhoto = existsSync(path.join(PHOTOS_DIR, 'familia.jpg'))
  ? { src: '/img/nosotros/familia.jpg', alt: 'La familia Ruales Mazo, detrás de Accesorios RM' }
  : { src: '/img/nosotros/feria-stand.jpg', alt: 'El equipo de Accesorios RM en su stand de feria, con aretes, pulseras y collares' };

/** Fotos de ferias en public/img/nosotros/ferias (la sección se oculta mientras esté vacía). */
const fairPhotos = existsSync(path.join(PHOTOS_DIR, 'ferias'))
  ? readdirSync(path.join(PHOTOS_DIR, 'ferias'))
      .filter(f => /\.(jpe?g|webp|png)$/i.test(f))
      .sort()
      .slice(0, 8)
      .map(f => `/img/nosotros/ferias/${f}`)
  : [];

export default function AboutPage() {
  return (
    <main className="flex-1">
      <section className="container grid items-center gap-10 py-14 md:grid-cols-2 md:gap-16 md:py-20">
        <div className="max-w-xl">
          <h1 className="animate-fade-up text-4xl leading-[1.05] sm:text-5xl lg:text-6xl">
            Hecho a mano, <span className="text-rm-gold italic">en familia</span>
          </h1>
          <p className="mt-6 animate-fade-up text-lg text-muted-foreground [animation-delay:120ms]">
            Somos Accesorios RM, un emprendimiento familiar de Pereira que crea accesorios hechos a mano: tobilleras delicadas,
            aretes elegantes, pulseras llenas de color y collares que no pasan desapercibidos.
          </p>
          <Link href="/tienda" className={cn(buttonVariants({ size: 'xl' }), 'mt-8 animate-fade-up [animation-delay:240ms]')}>
            Ver la tienda
          </Link>
        </div>
        <div className="relative aspect-[4/5] w-full animate-curtain overflow-hidden bg-rm-sand md:max-w-[520px] md:justify-self-end">
          <Image
            src={mainPhoto.src}
            alt={mainPhoto.alt}
            fill
            priority
            sizes="(min-width: 768px) 45vw, 100vw"
            className="animate-settle object-cover"
          />
        </div>
      </section>

      <section className="bg-rm-navy text-white">
        <div className="container grid gap-10 py-16 md:grid-cols-[2fr_3fr] md:gap-16 md:py-24">
          <Reveal>
            <h2 className="text-3xl leading-tight md:text-4xl">
              ¿Por qué <span className="font-swash text-rm-gold-light">RM</span>?
            </h2>
          </Reveal>
          <Reveal delay={120} className="max-w-2xl space-y-5 text-lg text-white/80">
            <p>
              RM son las iniciales de <strong className="font-medium text-white">Ruales Mazo</strong>, nuestra familia. Sin su
              apoyo este emprendimiento no habría sido posible, y por eso lleva su nombre.
            </p>
            <p>
              Accesorios RM es más que una marca de accesorios: es el apoyo, la dedicación y el cariño de una familia
              convertidos en piezas que puedes llevar contigo.
            </p>
          </Reveal>
        </div>
      </section>

      <section className="container grid gap-10 py-16 md:grid-cols-[2fr_3fr] md:gap-16 md:py-24">
        <Reveal>
          <h2 className="text-3xl leading-tight md:text-4xl">Hechas con detalle, pensadas para durar</h2>
        </Reveal>
        <Reveal delay={120} className="max-w-2xl space-y-5 text-lg text-muted-foreground">
          <p>
            Diseñamos y armamos cada accesorio a mano, cuidando ese detalle que lo hace distinto. Nos mueve el diseño propio y
            la artesanía bien hecha.
          </p>
          <p>Están pensados para acompañar tu outfit de todos los días o para brillar en una ocasión especial.</p>
        </Reveal>
      </section>

      {fairPhotos.length > 0 && (
        <section aria-labelledby="ferias" className="container grid gap-10 pb-16 md:grid-cols-[2fr_3fr] md:gap-16 md:pb-24">
          <Reveal>
            <h2 id="ferias" className="text-3xl leading-tight md:text-4xl">
              Nos vemos en ferias
            </h2>
          </Reveal>
          <ul
            className={cn(
              'grid gap-2',
              fairPhotos.length === 1 ? 'max-w-md' : fairPhotos.length === 2 ? 'grid-cols-2' : 'grid-cols-2 lg:grid-cols-3',
            )}
          >
            {fairPhotos.map((src, i) => (
              <Reveal as="li" variant="mask" delay={(i % 3) * 110} key={src} className="relative aspect-[3/4] overflow-hidden bg-rm-sand">
                <Image src={src} alt="Accesorios RM en una feria" fill sizes="(min-width: 768px) 30vw, 90vw" className="object-cover" />
              </Reveal>
            ))}
          </ul>
        </section>
      )}

      <section className="bg-rm-sand/60">
        <Reveal className="container flex flex-col items-center gap-6 py-16 text-center md:py-20">
          <h2 className="max-w-xl text-3xl leading-tight md:text-4xl">Gracias por acompañarnos en esta aventura</h2>
          <p className="max-w-md text-muted-foreground">Descubre nuestras piezas o síguenos para ver lo nuevo antes que nadie ✨</p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/tienda" className={buttonVariants({ size: 'xl' })}>
              Ver la tienda
            </Link>
            <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer" className={cn(buttonVariants({ size: 'xl', variant: 'outline' }), 'normal-case')}>
              <FaInstagram /> @accesoriosrm24
            </a>
          </div>
        </Reveal>
      </section>
    </main>
  );
}
