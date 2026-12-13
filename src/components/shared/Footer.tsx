import { cacheLife } from 'next/cache';
import Link from 'next/link';
import { legalLinks, navbarLinks, socialLinks } from '@/constants/links';
import { Logo } from './Logo';

/** Año actual, cacheado: se recalcula como mucho una vez al día */
async function getCurrentYear() {
  'use cache';
  cacheLife('days');
  return new Date().getFullYear();
}

export const Footer = async () => {
  const year = await getCurrentYear();

  return (
    <footer className="bg-rm-ink text-white/80">
      <div className="container grid grid-cols-2 gap-x-6 gap-y-8 py-10 md:gap-12 md:py-16 lg:grid-cols-4">
        <div className="col-span-2 flex flex-col gap-3 text-white md:col-span-1 md:gap-4">
          <Logo inverted />
          <p className="max-w-xs text-sm text-white/60">
            Accesorios para toda ocasión. Hechos para acompañarte. Domicilios en Pereira y envíos a toda
            Colombia.
          </p>
        </div>

        <div>
          <p className="tagline mb-2 text-xs text-rm-gold-light md:mb-4">Colecciones</p>
          <ul className="text-sm lg:space-y-2">
            {navbarLinks
              .filter(link => link.href !== '/' && link.href !== '/nosotros')
              .map(link => (
                <li key={link.id}>
                  <Link href={link.href} className="inline-flex min-h-10 items-center transition-colors hover:text-rm-gold-light md:min-h-11 lg:min-h-0">
                    {link.title}
                  </Link>
                </li>
              ))}
          </ul>
        </div>

        <div>
          <p className="tagline mb-2 text-xs text-rm-gold-light md:mb-4">Ayuda</p>
          <ul className="text-sm lg:space-y-2">
            <li>
              <Link href="/nosotros" className="inline-flex min-h-10 items-center transition-colors hover:text-rm-gold-light md:min-h-11 lg:min-h-0">
                Sobre nosotros
              </Link>
            </li>
            {legalLinks.map(link => (
              <li key={link.href}>
                <Link href={link.href} className="inline-flex min-h-10 items-center transition-colors hover:text-rm-gold-light md:min-h-11 lg:min-h-0">
                  {link.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="col-span-2 max-md:flex max-md:items-center max-md:justify-between max-md:gap-4 max-md:border-t max-md:border-white/10 max-md:pt-6 md:col-span-1">
          <div>
            <p className="tagline mb-1 text-xs text-rm-gold-light md:mb-4">Síguenos</p>
            <p className="text-sm text-white/60 md:mb-4">No te pierdas las novedades de Accesorios RM.</p>
          </div>
          <div className="flex gap-2">
            {socialLinks.map(link => (
              <a
                key={link.id}
                href={link.href}
                target="_blank"
                rel="noreferrer"
                aria-label={link.title}
                className="grid size-11 place-items-center rounded-full border border-white/15 transition-colors hover:border-rm-gold-light hover:bg-rm-gold-light hover:text-rm-ink"
              >
                {link.icon}
              </a>
            ))}
          </div>
        </div>
      </div>
      <div className="border-t border-white/10">
        <p className="container py-5 pr-20 text-left text-xs text-white/50 max-md:pb-[calc(1.25rem+env(safe-area-inset-bottom))] md:py-6 md:pr-0 md:text-center">
          © {year} Accesorios RM · Pereira, Colombia
        </p>
      </div>
    </footer>
  );
};
