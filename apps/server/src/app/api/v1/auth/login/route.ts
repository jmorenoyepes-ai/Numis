import { login } from '@/features/auth/auth';
import { supabaseAuthBackend } from '@/features/auth/supabase-backend';
import { withErrors } from '@/lib/http';
import { authRateLimit, clientIp } from '@/lib/rate-limit';

/** POST /api/v1/auth/login (RF-AUTH-04) */
export const POST = withErrors(async (request: Request) => {
  authRateLimit(clientIp(request));
  return Response.json(await login(await request.json(), supabaseAuthBackend));
});
