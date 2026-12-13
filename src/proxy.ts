import { getSessionCookie } from 'better-auth/cookies';
import { NextResponse, type NextRequest } from 'next/server';

/** Dominio oficial de la tienda (el único en el que funcionan el ingreso y el registro) */
const CANONICAL = process.env.NEXT_PUBLIC_SITE_URL ? new URL(process.env.NEXT_PUBLIC_SITE_URL) : null;

/**
 * 1. En producción, las direcciones alternativas de Vercel (p. ej. accersoriosrm-ecommerce-xxxx.vercel.app)
 *    redirigen al dominio oficial: allí el ingreso fallaría por "origen no confiable".
 * 2. Verificación optimista del panel y la cuenta: si no hay cookie de sesión, redirige a /ingresar.
 *    La autorización real (rol) se valida en el servidor en cada página y acción.
 */
export function proxy(request: NextRequest) {
  if (process.env.VERCEL_ENV === 'production' && CANONICAL && request.nextUrl.host !== CANONICAL.host) {
    const url = request.nextUrl.clone();
    url.protocol = CANONICAL.protocol;
    url.host = CANONICAL.host;
    url.port = '';
    return NextResponse.redirect(url, 308);
  }

  const { pathname } = request.nextUrl;
  const isPrivate = pathname.startsWith('/admin') || pathname.startsWith('/cuenta');
  if (isPrivate && !getSessionCookie(request)) {
    const url = new URL('/ingresar', request.url);
    url.searchParams.set('next', pathname + request.nextUrl.search);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  // Todas las páginas menos la API, los archivos de Next y los archivos estáticos (con extensión)
  matcher: ['/((?!api/|_next/|.*\\..*).*)'],
};
