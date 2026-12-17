import { changePassword } from '@/features/auth/account';
import { supabaseAuthBackend } from '@/features/auth/supabase-backend';
import { requireUser } from '@/lib/auth';
import { withErrors } from '@/lib/http';
import { authRateLimit, clientIp } from '@/lib/rate-limit';

/** POST /api/v1/me/password (RF-SET-03) */
export const POST = withErrors(async (request: Request) => {
  authRateLimit(clientIp(request));
  const user = await requireUser(request);
  await changePassword(user, await request.json(), supabaseAuthBackend);
  return new Response(null, { status: 204 });
});
