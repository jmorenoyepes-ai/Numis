import { ApiHttpError } from './http';

/**
 * Simple in-memory limit per IP (docs/07 › Límites): 10 attempts every 10 minutes.
 * On Vercel each instance has its own memory, so it is a basic brake; Supabase Auth
 * also limits on its side.
 */
export function createRateLimiter(max = 10, windowMs = 10 * 60_000, now: () => number = Date.now) {
  const hits = new Map<string, number[]>();
  return (key: string) => {
    const t = now();
    const recent = (hits.get(key) ?? []).filter((at) => t - at < windowMs);
    if (recent.length >= max) {
      throw new ApiHttpError(429, 'RATE_LIMITED', 'Demasiados intentos. Espera unos minutos.');
    }
    recent.push(t);
    hits.set(key, recent);
  };
}

export function clientIp(request: Request): string {
  return request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'desconocida';
}

export const authRateLimit = createRateLimiter();
