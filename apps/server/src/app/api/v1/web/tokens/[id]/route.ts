import { supabaseAuthBackend } from '@/features/auth/supabase-backend';
import { supabaseTokenBackend } from '@/features/tokens/supabase-backend';
import { revokeToken } from '@/features/tokens/tokens';
import { withErrors } from '@/lib/http';
import { requireSameOrigin, requireWebUser } from '@/lib/web-session';

/** DELETE /api/v1/web/tokens/:id → 204: revokes the token (it stops working at once). */
export const DELETE = withErrors(async (request: Request, context: { params: Promise<{ id: string }> }) => {
  requireSameOrigin(request);
  const { user, setCookies } = await requireWebUser(request, supabaseAuthBackend);
  await revokeToken(user.id, (await context.params).id, supabaseTokenBackend);
  const headers = new Headers();
  for (const c of setCookies) headers.append('set-cookie', c);
  return new Response(null, { status: 204, headers });
});
