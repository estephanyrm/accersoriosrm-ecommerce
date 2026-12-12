import Link from 'next/link';
import { STORE, STORE_LEGAL } from '@/config/store';
import { legalLinks } from '@/constants/links';
import { cn } from '@/lib/utils';

/** Plantilla de las páginas legales: medida de lectura cómoda y navegación entre documentos */
export const LegalDocument = ({ title, intro, children }: { title: string; intro: string; children: React.ReactNode }) => (
  <main className="container flex-1 py-12 md:py-16">
    <div className="grid gap-10 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-16">
      <nav aria-label="Documentos legales" className="lg:sticky lg:top-28 lg:self-start">
        <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm lg:flex-col">
          {legalLinks.map(l => (
            <li key={l.href}>
              <Link href={l.href} className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
                {l.title}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <article className="max-w-[68ch]">
        <h1 className="text-3xl leading-tight md:text-4xl">{title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">Última actualización: {STORE_LEGAL.updatedAt}</p>
        <p className="mt-6 text-base leading-relaxed">{intro}</p>
        <div
          className={cn(
            'mt-8 space-y-4 text-[0.95rem] leading-relaxed text-foreground/85',
            '[&_h2]:mt-10 [&_h2]:font-heading [&_h2]:text-xl [&_h2]:text-foreground',
            '[&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5 [&_strong]:font-medium [&_strong]:text-foreground',
            '[&_a]:underline [&_a]:underline-offset-4 hover:[&_a]:text-rm-gold',
          )}
        >
          {children}
        </div>
      </article>
    </div>
  </main>
);

/** Bloque con los datos de contacto del responsable */
export const LegalContact = () => (
  <ul>
    <li>
      <strong>Responsable:</strong> {STORE_LEGAL.holder} ({STORE.name})
    </li>
    {STORE_LEGAL.documentId && (
      <li>
        <strong>Documento:</strong> {STORE_LEGAL.documentId}
      </li>
    )}
    <li>
      <strong>Dirección:</strong> {STORE_LEGAL.address}
    </li>
    <li>
      <strong>Correo:</strong> <a href={`mailto:${STORE_LEGAL.email}`}>{STORE_LEGAL.email}</a>
    </li>
    <li>
      <strong>Teléfono y WhatsApp:</strong>{' '}
      <a href={`https://wa.me/${STORE.whatsapp}`} target="_blank" rel="noreferrer">
        {STORE_LEGAL.phone}
      </a>
    </li>
  </ul>
);
