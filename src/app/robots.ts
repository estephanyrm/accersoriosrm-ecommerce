import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site';

/** Indexa la tienda; deja fuera el panel, la cuenta, el checkout, los pedidos y la API */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/admin', '/cuenta', '/checkout', '/pedido/', '/api/', '/buscar', '/ingresar', '/registro', '/recuperar', '/restablecer'],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
