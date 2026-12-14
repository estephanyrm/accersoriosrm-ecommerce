import 'server-only';
import { createHash, randomBytes } from 'node:crypto';
import { db } from './db';
import { env, integrations } from './env';

export const RECEIPT_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'] as const;
export const MAX_RECEIPT_BYTES = 4 * 1024 * 1024;

/** Carpetas cuyos archivos solo ve el equipo (facturas y comprobantes de pago) */
export const PRIVATE_FOLDERS = new Set(['egresos', 'comprobantes']);

/** Prefijo de los archivos guardados en la base de datos */
export const STORED_FILE_PREFIX = '/api/media/';

const EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif',
  'application/pdf': 'pdf',
};

/** Error con un mensaje que se puede mostrar en el panel */
export class UploadError extends Error {}

/**
 * Guarda un archivo subido. Las imágenes públicas van a Cloudinary (firmado) si está configurado.
 * Los archivos privados (comprobantes, facturas) y todo lo demás se guardan en la base de datos y se
 * sirven desde /api/media, que solo se los muestra al equipo: en Cloudinary quedarían con una URL pública.
 */
export async function uploadFile(file: File, folder: string): Promise<{ url: string; publicId?: string }> {
  const ext = EXTENSIONS[file.type];
  if (!ext) throw new UploadError('Formato de archivo no permitido');

  if (integrations.cloudinary && !PRIVATE_FOLDERS.has(folder)) {
    const name = `${Date.now()}-${randomBytes(8).toString('hex')}`;
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const params = { folder: `accesoriosrm/${folder}`, public_id: name, timestamp };
    const toSign = Object.entries(params)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${k}=${v}`)
      .join('&');
    const signature = createHash('sha1').update(toSign + env.CLOUDINARY_API_SECRET).digest('hex');

    const body = new FormData();
    body.set('file', file);
    body.set('api_key', env.CLOUDINARY_API_KEY!);
    body.set('signature', signature);
    for (const [k, v] of Object.entries(params)) body.set(k, v);

    const res = await fetch(`https://api.cloudinary.com/v1_1/${env.CLOUDINARY_CLOUD_NAME}/auto/upload`, { method: 'POST', body });
    if (!res.ok) {
      const raw = await res.text();
      console.error(`[uploads] Cloudinary ${res.status} (${folder}, ${file.type}, ${file.size} B): ${raw}`);
      // Solo el equipo sube a Cloudinary (los comprobantes van a la base de datos): se le muestra el motivo real
      let reason = '';
      try {
        reason = String((JSON.parse(raw) as { error?: { message?: string } }).error?.message ?? '').slice(0, 160);
      } catch {
        // Cloudinary no respondió con JSON: queda solo el código de error
      }
      throw new UploadError(
        res.status === 401 || res.status === 403
          ? `Las credenciales de Cloudinary no son válidas${reason ? ` (${reason})` : ''}`
          : `Cloudinary rechazó el archivo (error ${res.status}${reason ? `: ${reason}` : ''})`,
      );
    }
    const json = (await res.json()) as { secure_url: string; public_id: string };
    return { url: json.secure_url, publicId: json.public_id };
  }

  const stored = await db.storedFile.create({
    data: { folder, contentType: file.type, size: file.size, data: new Uint8Array(await file.arrayBuffer()) },
    select: { id: true },
  });
  return { url: `${STORED_FILE_PREFIX}${stored.id}.${ext}` };
}

/** Borra de la base de datos los archivos que ya no se usan (no aplica a Cloudinary) */
export async function deleteStoredFiles(urls: (string | null | undefined)[]) {
  const ids = urls.flatMap(url => (url?.startsWith(STORED_FILE_PREFIX) ? [url.slice(STORED_FILE_PREFIX.length).split('.')[0]] : []));
  if (ids.length) await db.storedFile.deleteMany({ where: { id: { in: ids } } });
}

/** Mensaje para el panel a partir de un error de subida */
export const uploadErrorMessage = (error: unknown, fallback: string) =>
  error instanceof UploadError ? error.message : fallback;
