export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '');
export const SITE_NAME = 'Accesorios RM';

export const absoluteUrl = (path: string) => (path.startsWith('http') ? path : `${SITE_URL}${path}`);

/** Serializa JSON-LD de forma segura para <script> */
export const jsonLd = (data: unknown) => ({ __html: JSON.stringify(data).replace(/</g, '\\u003c') });
