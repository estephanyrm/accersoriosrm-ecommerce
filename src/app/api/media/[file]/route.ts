import { db } from '@/server/db';
import { getSession, isStaff } from '@/server/session';
import { PRIVATE_FOLDERS } from '@/server/uploads';

/** Sirve los archivos guardados en la base de datos (/api/media/<id>.<ext>) */
export async function GET(_request: Request, { params }: RouteContext<'/api/media/[file]'>) {
  const { file } = await params;
  const id = file.split('.')[0];
  if (!/^[a-z0-9]{20,40}$/.test(id)) return new Response('No encontrado', { status: 404 });

  const stored = await db.storedFile.findUnique({ where: { id }, select: { folder: true, contentType: true, data: true } });
  if (!stored) return new Response('No encontrado', { status: 404 });

  // Facturas y comprobantes de pago: solo el equipo
  const isPrivate = PRIVATE_FOLDERS.has(stored.folder);
  if (isPrivate) {
    const session = await getSession();
    if (!session || !isStaff((session.user as { role?: string }).role)) return new Response('No autorizado', { status: 401 });
  }

  return new Response(new Uint8Array(stored.data), {
    headers: {
      'Content-Type': stored.contentType,
      'Content-Length': String(stored.data.length),
      // Un archivo nunca cambia: un reemplazo crea otro id
      'Cache-Control': isPrivate ? 'private, max-age=3600' : 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
      'X-Robots-Tag': 'noindex',
      ...(stored.contentType === 'application/pdf' && { 'Content-Disposition': 'inline' }),
    },
  });
}
