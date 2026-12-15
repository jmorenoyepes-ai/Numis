import { signup } from '@/features/auth/auth';
import { supabaseAuthBackend } from '@/features/auth/supabase-backend';
import { withErrors } from '@/lib/http';
import { authRateLimit, clientIp } from '@/lib/rate-limit';

/** POST /api/v1/auth/signup (RF-AUTH-01..03) */
export const POST = withErrors(async (request: Request) => {
  authRateLimit(clientIp(request));
  return Response.json(await signup(await request.json(), supabaseAuthBackend), { status: 201 });
});
