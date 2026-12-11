import 'server-only';
import { createHash, randomBytes } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { env, integrations } from './env';

export const RECEIPT_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'] as const;
export const MAX_RECEIPT_BYTES = 4 * 1024 * 1024;

/** Sube un archivo a Cloudinary (firmado). En desarrollo sin Cloudinary lo guarda en public/uploads. */
export async function uploadFile(file: File, folder: string): Promise<{ url: string; publicId?: string }> {
  const name = `${Date.now()}-${randomBytes(8).toString('hex')}`;

  if (integrations.cloudinary) {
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
    if (!res.ok) throw new Error(`Cloudinary ${res.status}: ${await res.text()}`);
    const json = (await res.json()) as { secure_url: string; public_id: string };
    return { url: json.secure_url, publicId: json.public_id };
  }

  if (env.NODE_ENV === 'production') throw new Error('Cloudinary no está configurado');
  const ext = file.type === 'application/pdf' ? 'pdf' : file.type.split('/')[1];
  const dir = path.join(process.cwd(), 'public', 'uploads', folder);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, `${name}.${ext}`), Buffer.from(await file.arrayBuffer()));
  return { url: `/uploads/${folder}/${name}.${ext}` };
}
