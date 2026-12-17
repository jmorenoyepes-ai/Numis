import { supabaseAuthBackend } from '@/features/auth/supabase-backend';
import { supabaseSyncBackend } from '@/features/sync/supabase-backend';
import { webChanges } from '@/features/web/web';
import { withErrors } from '@/lib/http';
import { jsonWithCookies, requireSameOrigin, requireWebUser } from '@/lib/web-session';

/** POST /api/v1/web/changes (HU-72): create, edit or archive/delete from the web. */
export const POST = withErrors(async (request: Request) => {
  requireSameOrigin(request);
  const { user, setCookies } = await requireWebUser(request, supabaseAuthBackend);
  return jsonWithCookies(
    await webChanges(user.id, await request.json(), supabaseSyncBackend),
    setCookies,
  );
});
