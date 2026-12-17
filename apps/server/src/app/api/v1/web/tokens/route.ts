import { supabaseAuthBackend } from '@/features/auth/supabase-backend';
import { supabaseTokenBackend } from '@/features/tokens/supabase-backend';
import { createToken, listTokens } from '@/features/tokens/tokens';
import { withErrors } from '@/lib/http';
import { jsonWithCookies, requireSameOrigin, requireWebUser } from '@/lib/web-session';

/** GET /api/v1/web/tokens (HU-81): the user's active personal tokens, without the secret. */
export const GET = withErrors(async (request: Request) => {
  const { user, setCookies } = await requireWebUser(request, supabaseAuthBackend);
  return jsonWithCookies({ tokens: await listTokens(user.id, supabaseTokenBackend) }, setCookies, {
    headers: { 'cache-control': 'no-store' },
  });
});

/** POST /api/v1/web/tokens `{ name }` → `{ token, ... }`, shown only this once. */
export const POST = withErrors(async (request: Request) => {
  requireSameOrigin(request);
  const { user, setCookies } = await requireWebUser(request, supabaseAuthBackend);
  return jsonWithCookies(await createToken(user.id, await request.json(), supabaseTokenBackend), setCookies, {
    status: 201,
    headers: { 'cache-control': 'no-store' },
  });
});
