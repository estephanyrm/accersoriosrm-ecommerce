'use client';

import { FileUp, Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { toast } from '@/lib/toast';
import { Button } from '@/components/ui/button';
import { prepareImage } from '@/lib/upload-client';

export const ReceiptUpload = ({ token }: { token: string }) => {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const upload = async () => {
    if (!file) return;
    setUploading(true);
    try {
      // Las fotos grandes del celular se reducen antes de enviarlas
      const ready = await prepareImage(file);
      if (ready.size > 4 * 1024 * 1024) throw new Error('El archivo supera 4 MB. Envía una foto o captura más liviana.');
      const body = new FormData();
      body.set('file', ready);
      const res = await fetch(`/api/pedidos/${token}/comprobante`, { method: 'POST', body }).catch(() => {
        throw new Error('Sin conexión. Revisa tu internet e intenta de nuevo.');
      });
      const json = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      if (!res.ok) throw new Error(json?.error ?? (res.status === 413 ? 'El archivo supera 4 MB' : 'No pudimos subir el archivo'));
      toast.success('¡Recibimos tu comprobante! Lo verificaremos muy pronto.');
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error && error.message ? error.message : 'No pudimos subir el archivo');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp,application/pdf"
        className="sr-only"
        onChange={e => setFile(e.target.files?.[0] ?? null)}
        aria-label="Comprobante de pago"
      />
      <Button type="button" variant="outline" className="h-11" onClick={() => input.current?.click()}>
        <FileUp /> {file ? 'Cambiar archivo' : 'Elegir comprobante'}
      </Button>
      {file && <span className="truncate text-sm text-muted-foreground">{file.name}</span>}
      <Button type="button" className="h-11 sm:ml-auto" disabled={!file || uploading} onClick={upload}>
        {uploading && <Loader2 className="animate-spin" />} Enviar comprobante
      </Button>
    </div>
  );
};
