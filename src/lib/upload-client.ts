'use client';

/** Lado más largo de las fotos al subirlas: suficiente para el zoom de la galería */
const MAX_SIDE = 2000;
const MAX_BYTES = 4 * 1024 * 1024;
const RESIZABLE = ['image/jpeg', 'image/png', 'image/webp'];

/**
 * Reduce fotos grandes en el navegador antes de subirlas (WebP, máx. 2000 px).
 * Así las fotos del celular, que suelen pesar más de 4 MB, se suben sin error.
 * Los PDF y los formatos que el navegador no puede abrir se envían tal cual.
 */
export async function prepareImage(file: File): Promise<File> {
  if (!RESIZABLE.includes(file.type)) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size <= 1024 * 1024) {
      bitmap.close();
      return file;
    }
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/webp', 0.86));
    if (!blob || blob.type !== 'image/webp' || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.\w+$/, '') + '.webp', { type: 'image/webp' });
  } catch {
    return file;
  }
}

const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'application/pdf'];

/** Sube un archivo al panel y devuelve su URL, o lanza un Error con un mensaje para mostrar */
export async function uploadAdminFile(original: File, folder?: string): Promise<{ url: string; publicId: string | null }> {
  if (/heic|heif/i.test(original.type) || /\.(heic|heif)$/i.test(original.name))
    throw new Error('Las fotos HEIC del iPhone no se pueden subir. Expórtala como JPG o haz una captura de pantalla.');
  if (original.type && !ACCEPTED.includes(original.type)) throw new Error('Formato no permitido. Usa JPG, PNG o WEBP.');

  const file = await prepareImage(original);
  if (file.size > MAX_BYTES) throw new Error('El archivo pesa más de 4 MB. Usa una foto más liviana.');

  const body = new FormData();
  body.set('file', file);
  if (folder) body.set('folder', folder);

  let res: Response;
  try {
    res = await fetch('/api/admin/uploads', { method: 'POST', body });
  } catch {
    throw new Error('Sin conexión. Revisa tu internet e intenta de nuevo.');
  }
  const json = (await res.json().catch(() => null)) as { url?: string; publicId?: string; error?: string } | null;
  if (res.ok && json?.url) return { url: json.url, publicId: json.publicId ?? null };
  if (res.status === 401) throw new Error('Tu sesión expiró. Vuelve a ingresar.');
  if (res.status === 413) throw new Error('El archivo pesa más de 4 MB. Usa una foto más liviana.');
  throw new Error(json?.error ?? 'No se pudo subir el archivo. Intenta de nuevo.');
}
