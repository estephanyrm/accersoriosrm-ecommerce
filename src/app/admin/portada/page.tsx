import type { Metadata } from 'next';
import Image from 'next/image';
import { EmptyRow } from '@/components/admin/fields';
import { tableHeadClass, thClass } from '@/components/admin/table-styles';
import { HeroSlideDialog, HeroSlideRowActions } from '@/components/admin/HeroSlideDialog';
import { PageHeader, StatusBadge } from '@/components/admin/PageHeader';
import { DEFAULT_HERO_IMAGE } from '@/lib/hero';
import { db } from '@/server/db';
import { requireStaff } from '@/server/session';

export const metadata: Metadata = { title: 'Portada' };

export default async function HeroPage() {
  await requireStaff(undefined, '/admin/portada');
  const slides = await db.heroSlide.findMany({ orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }] });
  const shownId = slides.find(s => s.isActive)?.id;

  return (
    <>
      <PageHeader
        title="Portada"
        description="El mensaje principal de la página de inicio. Se muestra el primer banner activo; los demás quedan guardados para otras temporadas."
        actions={<HeroSlideDialog />}
      />
      <div className="space-y-4 p-6 lg:p-10">
        {!shownId && (
          <p role="status" className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            No hay banners activos: la página de inicio muestra el mensaje predeterminado.
          </p>
        )}
        <div className="overflow-x-auto rounded-xl border bg-white">
          <table className="w-full text-sm">
            <thead className={tableHeadClass}>
              <tr>
                <th className={thClass}>Banner</th>
                <th className={thClass}>Botón</th>
                <th className={thClass}>Estado</th>
                <th className="px-4 py-3">
                  <span className="sr-only">Acciones</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {slides.map((s, i) => (
                <tr key={s.id} className={s.id === shownId ? 'bg-rm-cream/50' : 'hover:bg-rm-cream/40'}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <span className="relative h-12 w-16 shrink-0 overflow-hidden rounded-md bg-rm-sand">
                        <Image src={s.mediaUrl || DEFAULT_HERO_IMAGE} alt="" fill sizes="64px" className="object-cover" />
                      </span>
                      <span className="min-w-0">
                        <span className="block font-medium">
                          {s.title} {s.highlight && <span className="text-rm-gold italic">{s.highlight}</span>}
                        </span>
                        {s.subtitle && <span className="line-clamp-1 max-w-md text-xs text-muted-foreground">{s.subtitle}</span>}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs whitespace-nowrap">
                    {s.ctaLabel ?? 'Descubre la colección'}
                    <span className="block text-muted-foreground">{s.ctaHref ?? '/tienda'}</span>
                  </td>
                  <td className="px-4 py-3">
                    {s.id === shownId ? (
                      <StatusBadge label="En la página de inicio" tone="bg-rm-navy text-white" />
                    ) : (
                      <StatusBadge label={s.isActive ? 'Guardado' : 'Inactivo'} tone={s.isActive ? 'bg-emerald-100 text-emerald-900' : 'bg-zinc-100 text-zinc-700'} />
                    )}
                  </td>
                  <td className="px-2 py-2">
                    <HeroSlideRowActions
                      isFirst={i === 0}
                      isLast={i === slides.length - 1}
                      isShown={s.id === shownId}
                      slide={{
                        id: s.id,
                        title: s.title,
                        highlight: s.highlight ?? '',
                        subtitle: s.subtitle ?? '',
                        ctaLabel: s.ctaLabel ?? '',
                        ctaHref: s.ctaHref ?? '',
                        mediaUrl: s.mediaUrl === DEFAULT_HERO_IMAGE ? null : s.mediaUrl,
                        isActive: s.isActive,
                      }}
                    />
                  </td>
                </tr>
              ))}
              {slides.length === 0 && <EmptyRow colSpan={4}>Todavía no hay banners.</EmptyRow>}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
