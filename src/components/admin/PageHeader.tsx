import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export const PageHeader = ({
  title,
  description,
  actions,
  back,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  /** Enlace para volver a la lista */
  back?: { href: string; label: string };
}) => (
  <header className="flex flex-wrap items-end justify-between gap-4 border-b bg-white/60 px-6 py-6 lg:px-10">
    <div>
      {back && (
        <Link href={back.href} className="mb-2 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground">
          <ArrowLeft className="size-4" /> {back.label}
        </Link>
      )}
      <h1 className="text-2xl md:text-3xl">{title}</h1>
      {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
    </div>
    {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
  </header>
);

export const StatusBadge = ({ label, tone }: { label: string; tone: string }) => (
  <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${tone}`}>{label}</span>
);
