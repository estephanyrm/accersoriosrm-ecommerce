export const PageHeader = ({ title, description, actions }: { title: string; description?: string; actions?: React.ReactNode }) => (
  <header className="flex flex-wrap items-end justify-between gap-4 border-b bg-white/60 px-6 py-6 lg:px-10">
    <div>
      <h1 className="text-2xl md:text-3xl">{title}</h1>
      {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
    </div>
    {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
  </header>
);

export const StatusBadge = ({ label, tone }: { label: string; tone: string }) => (
  <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${tone}`}>{label}</span>
);
