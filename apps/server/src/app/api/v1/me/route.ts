import { deleteAccount } from '@/features/auth/account';
import { supabaseAuthBackend } from '@/features/auth/supabase-backend';
import { requireUser } from '@/lib/auth';
import { withErrors } from '@/lib/http';

/** DELETE /api/v1/me (RF-AUTH-09) */
export const DELETE = withErrors(async (request: Request) => {
  const user = await requireUser(request);
  await deleteAccount(user, await request.json(), supabaseAuthBackend);
  return new Response(null, { status: 204 });
});
