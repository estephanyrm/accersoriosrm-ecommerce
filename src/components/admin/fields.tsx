'use client';

import { ImagePlus, Loader2, Trash2, X } from 'lucide-react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useRef, useState, useTransition } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { uploadAdminFile } from '@/lib/upload-client';
import { cn } from '@/lib/utils';

export const selectClass =
  'mt-1 h-9 w-full rounded-lg border border-input bg-white px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50';

export const FieldError = ({ message }: { message?: string }) => (message ? <p className="mt-1 text-xs text-destructive">{message}</p> : null);

/** Campo de pesos con separador de miles; guarda solo dígitos */
export const MoneyInput = ({
  id,
  value,
  onChange,
  placeholder = '0',
  prefix = '$',
}: {
  id: string;
  value: string;
  onChange: (digits: string) => void;
  placeholder?: string;
  prefix?: string;
}) => (
  <div className="mt-1 flex items-center rounded-lg border border-input bg-white pl-2.5 text-sm text-muted-foreground focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50">
    {prefix}
    <input
      id={id}
      inputMode="numeric"
      value={value ? Number(value).toLocaleString('es-CO') : ''}
      onChange={e => onChange(e.target.value.replace(/\D/g, '').slice(0, 9))}
      placeholder={placeholder}
      className="h-9 w-full rounded-r-lg bg-transparent px-2 text-foreground outline-none"
    />
  </div>
);

/** Interruptor con texto, accesible como casilla */
export const ToggleField = ({ id, label, hint, checked, onChange }: { id: string; label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) => (
  <label htmlFor={id} className="flex cursor-pointer items-start gap-3 rounded-lg border bg-white px-3 py-2.5">
    <input id={id} type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} className="mt-0.5 size-4 accent-rm-navy" />
    <span className="text-sm">
      <span className="font-medium">{label}</span>
      {hint && <span className="block text-xs text-muted-foreground">{hint}</span>}
    </span>
  </label>
);

/** Sube una imagen y muestra su vista previa */
export const ImageField = ({
  label,
  value,
  onChange,
  folder,
  aspect = 'aspect-square',
  hint,
}: {
  label: string;
  value: string | null;
  onChange: (url: string | null) => void;
  folder: string;
  aspect?: string;
  hint?: string;
}) => {
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const upload = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const { url } = await uploadAdminFile(file, folder);
      onChange(url);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo subir la imagen');
    } finally {
      setUploading(false);
      if (input.current) input.current.value = '';
    }
  };

  return (
    <div>
      <Label>{label}</Label>
      {value ? (
        <div className={cn('relative mt-1 overflow-hidden rounded-lg border bg-rm-sand', aspect)}>
          <Image src={value} alt="" fill sizes="320px" className="object-cover" />
          <Button type="button" size="icon-sm" variant="secondary" className="absolute top-2 right-2 bg-white/90" onClick={() => onChange(null)} aria-label="Quitar imagen">
            <X />
          </Button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={uploading}
          className={cn(
            'mt-1 flex w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-rm-gold/50 bg-white text-sm text-muted-foreground transition-colors hover:border-rm-gold hover:text-foreground disabled:opacity-60',
            aspect,
          )}
        >
          {uploading ? <Loader2 className="size-5 animate-spin" /> : <ImagePlus className="size-5" />}
          {uploading ? 'Subiendo…' : 'Subir imagen'}
        </button>
      )}
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/avif" hidden onChange={e => upload(e.target.files)} />
    </div>
  );
};

/** Botón de eliminar con confirmación, refresca la página al terminar */
export const DeleteButton = ({
  label,
  confirm,
  action,
  success,
}: {
  label: string;
  confirm: string;
  action: () => Promise<{ ok: boolean; error?: string }>;
  success: string;
}) => {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <Button
      type="button"
      size="icon-sm"
      variant="ghost"
      className="text-destructive"
      disabled={pending}
      aria-label={label}
      onClick={() =>
        start(async () => {
          if (!window.confirm(confirm)) return;
          const result = await action();
          if (!result.ok) {
            toast.error(result.error ?? 'No se pudo eliminar');
            return router.refresh();
          }
          toast.success(success);
          router.refresh();
        })
      }
    >
      {pending ? <Loader2 className="animate-spin" /> : <Trash2 />}
    </Button>
  );
};

export const EmptyRow = ({ colSpan, children }: { colSpan: number; children: React.ReactNode }) => (
  <tr>
    <td colSpan={colSpan} className="px-4 py-12 text-center text-muted-foreground">
      {children}
    </td>
  </tr>
);

export const thClass = 'px-4 py-3 font-medium';
export const tableHeadClass = 'border-b bg-rm-cream/60 text-left text-xs tracking-wide text-muted-foreground uppercase';
