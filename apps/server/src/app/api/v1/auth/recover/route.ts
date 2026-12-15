import { recover } from '@/features/auth/auth';
import { supabaseAuthBackend } from '@/features/auth/supabase-backend';
import { withErrors } from '@/lib/http';
import { authRateLimit, clientIp } from '@/lib/rate-limit';

/** POST /api/v1/auth/recover (RF-AUTH-05). Always 202: never reveals if the email exists. */
export const POST = withErrors(async (request: Request) => {
  authRateLimit(clientIp(request));
  await recover(await request.json(), supabaseAuthBackend);
  return new Response(null, { status: 202 });
});
