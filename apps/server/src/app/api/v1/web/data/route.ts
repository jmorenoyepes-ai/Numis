import { supabaseAuthBackend } from '@/features/auth/supabase-backend';
import { supabaseSyncBackend } from '@/features/sync/supabase-backend';
import { webData } from '@/features/web/web';
import { withErrors } from '@/lib/http';
import { jsonWithCookies, requireWebUser } from '@/lib/web-session';

/** GET /api/v1/web/data (HU-71, HU-73): the user's pockets, categories, goals and movements. */
export const GET = withErrors(async (request: Request) => {
  const { user, setCookies } = await requireWebUser(request, supabaseAuthBackend);
  return jsonWithCookies(await webData(user.id, supabaseSyncBackend), setCookies, {
    headers: { 'cache-control': 'no-store' },
  });
});
