import { login } from '@/features/auth/auth';
import { supabaseAuthBackend } from '@/features/auth/supabase-backend';
import { withErrors } from '@/lib/http';
import { authRateLimit, clientIp } from '@/lib/rate-limit';
import {
  clearSessionCookies,
  jsonWithCookies,
  requireSameOrigin,
  sessionCookies,
} from '@/lib/web-session';

/** POST /api/v1/web/session (HU-70): same login as the app, but the tokens stay in httpOnly cookies. */
export const POST = withErrors(async (request: Request) => {
  requireSameOrigin(request);
  authRateLimit(clientIp(request));
  const { session, profile } = await login(await request.json(), supabaseAuthBackend);
  return jsonWithCookies({ profile }, sessionCookies(request, session));
});

/** DELETE /api/v1/web/session: closes the web session. */
export const DELETE = withErrors(async (request: Request) => {
  requireSameOrigin(request);
  const headers = new Headers();
  for (const c of clearSessionCookies(request)) headers.append('set-cookie', c);
  return new Response(null, { status: 204, headers });
});
