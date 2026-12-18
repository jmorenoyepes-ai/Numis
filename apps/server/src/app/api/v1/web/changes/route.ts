import { after } from 'next/server';
import { supabaseAuthBackend } from '@/features/auth/supabase-backend';
import { movementNotices, notifyMovements } from '@/features/notify/notify';
import { supabaseNotifyBackend } from '@/features/notify/supabase-backend';
import { supabaseSyncBackend } from '@/features/sync/supabase-backend';
import { WEB_DEVICE_ID, webChanges } from '@/features/web/web';
import { withErrors } from '@/lib/http';
import { mailer } from '@/lib/mailer';
import { jsonWithCookies, requireSameOrigin, requireWebUser } from '@/lib/web-session';

/** POST /api/v1/web/changes (HU-72): create, edit or archive/delete from the web. Emails like the sync (HU-91). */
export const POST = withErrors(async (request: Request) => {
  requireSameOrigin(request);
  const { user, setCookies } = await requireWebUser(request, supabaseAuthBackend);
  const body = (await request.json()) as { changes?: unknown };
  const response = await webChanges(user.id, body, supabaseSyncBackend);
  const notices = movementNotices({ deviceId: WEB_DEVICE_ID, changes: body.changes }, response.results, new Date());
  if (notices.length > 0) after(() => notifyMovements(user.id, notices, supabaseNotifyBackend, mailer()));
  return jsonWithCookies(response, setCookies);
});
