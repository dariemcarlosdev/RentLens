import { NextResponse, type NextRequest } from 'next/server';
import { isAuthorized, isSameOriginRequest } from '@/features/access/auth';

/**
 * Single-user shared secret for the whole app (pages and /api). The browser asks for the
 * password once (HTTP Basic) and resends it on every same-site request, so the secret never
 * ships in client JavaScript.
 *
 * APP_USERNAME (optional): when set, the Basic username must match; when unset it is ignored.
 * APP_PASSWORD unset: open in development, closed (503) in production.
 */
export function proxy(request: NextRequest) {
  const password = process.env.APP_PASSWORD;

  if (!password) {
    if (process.env.NODE_ENV === 'production') {
      return new NextResponse('APP_PASSWORD no está configurado.', { status: 503 });
    }
    return NextResponse.next();
  }

  if (!isSameOriginRequest(request.method, request.headers.get('origin'), request.headers.get('host'))) {
    return new NextResponse('Origen no permitido.', { status: 403 });
  }

  if (!isAuthorized(request.headers.get('authorization'), password, process.env.APP_USERNAME)) {
    return new NextResponse('Autenticación requerida.', {
      status: 401,
      headers: { 'WWW-Authenticate': 'Basic realm="RentLens", charset="UTF-8"' },
    });
  }

  return NextResponse.next();
}

export const config = {
  // Static assets stay public so the PWA manifest and icons load without credentials.
  matcher: ['/((?!_next/static|_next/image|favicon.ico|icon.svg|apple-icon|manifest.json).*)'],
};
