import { getSession, isStaff } from '@/server/session';
import { uploadErrorMessage, uploadFile } from '@/server/uploads';

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
const MAX_BYTES = 4 * 1024 * 1024;

/** Subida de fotos del catálogo y facturas de egresos (solo equipo). Next/Image las sirve en WebP/AVIF optimizadas. */
export async function POST(request: Request) {
  const session = await getSession();
  if (!session || !isStaff((session.user as { role?: string }).role)) return Response.json({ error: 'No autorizado' }, { status: 401 });

  const form = await request.formData().catch(() => null);
  const file = form?.get('file');
  const requested = form?.get('folder');
  const folder = requested === 'banners' || requested === 'egresos' || requested === 'looks' ? requested : 'productos';
  // Las facturas de egresos también pueden ser PDF
  const allowed = folder === 'egresos' ? [...IMAGE_TYPES, 'application/pdf'] : IMAGE_TYPES;
  if (!(file instanceof File)) return Response.json({ error: 'Adjunta un archivo' }, { status: 400 });
  if (!allowed.includes(file.type)) return Response.json({ error: folder === 'egresos' ? 'Usa una foto o un PDF' : 'Usa JPG, PNG, WEBP o AVIF' }, { status: 415 });
  if (file.size > MAX_BYTES) return Response.json({ error: 'El archivo supera 4 MB' }, { status: 413 });

  try {
    const result = await uploadFile(file, folder);
    return Response.json(result);
  } catch (error) {
    console.error('[admin-upload]', error);
    return Response.json({ error: uploadErrorMessage(error, 'No se pudo guardar el archivo. Intenta de nuevo.') }, { status: 500 });
  }
}
