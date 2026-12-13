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
      <div className="container grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-4">
        <div className="flex flex-col gap-4 text-white">
          <Logo inverted />
          <p className="max-w-xs text-sm text-white/60">
            Accesorios para toda ocasión. Hechos para acompañarte. Domicilios en Pereira y envíos a toda
            Colombia.
          </p>
        </div>

        <div>
          <p className="tagline mb-4 text-xs text-rm-gold-light">Colecciones</p>
          <ul className="text-sm lg:space-y-2">
            {navbarLinks
              .filter(link => link.href !== '/' && link.href !== '/nosotros')
              .map(link => (
                <li key={link.id}>
                  <Link href={link.href} className="inline-flex min-h-11 items-center transition-colors hover:text-rm-gold-light lg:min-h-0">
                    {link.title}
                  </Link>
                </li>
              ))}
          </ul>
        </div>

        <div>
          <p className="tagline mb-4 text-xs text-rm-gold-light">Ayuda</p>
          <ul className="text-sm lg:space-y-2">
            <li>
              <Link href="/nosotros" className="inline-flex min-h-11 items-center transition-colors hover:text-rm-gold-light lg:min-h-0">
                Sobre nosotros
              </Link>
            </li>
            {legalLinks.map(link => (
              <li key={link.href}>
                <Link href={link.href} className="inline-flex min-h-11 items-center transition-colors hover:text-rm-gold-light lg:min-h-0">
                  {link.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="tagline mb-4 text-xs text-rm-gold-light">Síguenos</p>
          <p className="mb-4 text-sm text-white/60">No te pierdas las novedades de Accesorios RM.</p>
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
        <p className="container pt-6 pb-[calc(88px+env(safe-area-inset-bottom))] text-center text-xs text-white/50 lg:pb-6">
          © {year} Accesorios RM · Pereira, Colombia
        </p>
      </div>
    </footer>
  );
};
