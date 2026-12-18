import type { Session } from '@numis/shared';
import type { AuthBackend } from '@/features/auth/backend';
import { type AuthUser, supabaseTokenVerifier, type TokenVerifier } from './auth';
import { ApiHttpError } from './http';

/**
 * Web session (HU-70). The browser never sees the tokens: they travel in httpOnly cookies,
 * so a script on the page can't steal them (the phone keeps them in expo-secure-store).
 */
export const ACCESS_COOKIE = 'numis_at';
export const REFRESH_COOKIE = 'numis_rt';
const REFRESH_MAX_AGE = 30 * 24 * 60 * 60;

function cookie(name: string, value: string, maxAge: number, secure: boolean): string {
  return [
    `${name}=${encodeURIComponent(value)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${Math.max(0, Math.floor(maxAge))}`,
    ...(secure ? ['Secure'] : []),
  ].join('; ');
}

const isSecure = (request: Request) => new URL(request.url).protocol === 'https:';

/** Set-Cookie headers for a new session (login or refresh). */
export function sessionCookies(request: Request, session: Session, nowMs = Date.now()): string[] {
  const secure = isSecure(request);
  return [
    cookie(ACCESS_COOKIE, session.access_token, session.expires_at - nowMs / 1000, secure),
    cookie(REFRESH_COOKIE, session.refresh_token, REFRESH_MAX_AGE, secure),
  ];
}

/** Set-Cookie headers that close the session. */
export function clearSessionCookies(request: Request): string[] {
  const secure = isSecure(request);
  return [cookie(ACCESS_COOKIE, '', 0, secure), cookie(REFRESH_COOKIE, '', 0, secure)];
}

export function readCookie(request: Request, name: string): string | null {
  const header = request.headers.get('cookie');
  if (!header) return null;
  for (const part of header.split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) return decodeURIComponent(rest.join('='));
  }
  return null;
}

/**
 * Cookies go with every request to the site, so a write must come from the site itself
 * (CSRF). SameSite=Lax already blocks most cases; this also checks Origin.
 */
export function requireSameOrigin(request: Request): void {
  const origin = request.headers.get('origin');
  if (origin !== null && origin !== new URL(request.url).origin) {
    throw new ApiHttpError(403, 'FORBIDDEN', 'Origen no permitido');
  }
}

/**
 * The user of the web session. If the access token expired, it is renewed with the refresh
 * token and `setCookies` carries the new cookies for the response.
 */
export async function requireWebUser(
  request: Request,
  auth: Pick<AuthBackend, 'refreshSession'>,
  verify: TokenVerifier = supabaseTokenVerifier,
): Promise<{ user: AuthUser; setCookies: string[] }> {
  const access = readCookie(request, ACCESS_COOKIE);
  const user = access ? await verify(access) : null;
  if (user) return { user, setCookies: [] };

  const refresh = readCookie(request, REFRESH_COOKIE);
  const renewed = refresh ? await auth.refreshSession(refresh) : null;
  if (renewed) {
    const fresh = await verify(renewed.session.access_token);
    if (fresh) return { user: fresh, setCookies: sessionCookies(request, renewed.session) };
  }
  throw new ApiHttpError(401, 'UNAUTHORIZED', 'Inicia sesión para ver tus datos');
}

/** JSON response with Set-Cookie headers. */
export function jsonWithCookies(
  body: unknown,
  setCookies: readonly string[],
  init: ResponseInit = {},
): Response {
  const headers = new Headers(init.headers);
  for (const c of setCookies) headers.append('set-cookie', c);
  return Response.json(body, { ...init, headers });
}

/**
 * Secret of the browser that asked for a sign-in QR (HU-93), one cookie per QR so two tabs
 * (or a double request) never overwrite each other. Only sent to the QR endpoints.
 */
export const qrCookieName = (linkId: string) => `numis_qr_${linkId.replace(/[^0-9a-f-]/gi, '')}`;

export function qrCookie(
  request: Request,
  linkId: string,
  secret: string,
  maxAge = 5 * 60,
): string {
  return [
    `${qrCookieName(linkId)}=${encodeURIComponent(secret)}`,
    'Path=/api/v1/web/qr',
    'HttpOnly',
    'SameSite=Strict',
    `Max-Age=${maxAge}`,
    ...(isSecure(request) ? ['Secure'] : []),
  ].join('; ');
}
