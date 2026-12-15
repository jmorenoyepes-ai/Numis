import { ApiHttpError } from './http';
import { supabaseAdmin } from './supabase';

export interface AuthUser {
  id: string;
  email: string | null;
}

/** Checks an access token and returns its user, or null if it is invalid or expired. */
export type TokenVerifier = (accessToken: string) => Promise<AuthUser | null>;

export const supabaseTokenVerifier: TokenVerifier = async (accessToken) => {
  const { data, error } = await supabaseAdmin().auth.getUser(accessToken);
  if (error || !data.user) return null;
  return { id: data.user.id, email: data.user.email ?? null };
};

export function bearerToken(request: Request): string | null {
  const header = request.headers.get('authorization');
  if (!header) return null;
  const match = /^Bearer\s+(\S+)$/i.exec(header.trim());
  return match?.[1] ?? null;
}

/**
 * Returns the authenticated user. The user id used by every endpoint comes from here,
 * never from the request body (CLAUDE.md › regla 8).
 */
export async function requireUser(
  request: Request,
  verify: TokenVerifier = supabaseTokenVerifier,
): Promise<AuthUser> {
  const token = bearerToken(request);
  if (!token) throw new ApiHttpError(401, 'UNAUTHORIZED', 'Falta el token de acceso');
  const user = await verify(token);
  if (!user) throw new ApiHttpError(401, 'UNAUTHORIZED', 'Sesión inválida o vencida');
  return user;
}
