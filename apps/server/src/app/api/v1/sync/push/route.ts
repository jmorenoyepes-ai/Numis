import { push } from '@/features/sync/sync';
import { supabaseSyncBackend } from '@/features/sync/supabase-backend';
import { requireUser } from '@/lib/auth';
import { withErrors } from '@/lib/http';

/** POST /api/v1/sync/push (RF-SYNC-01, RF-SYNC-04) */
export const POST = withErrors(async (request: Request) => {
  const user = await requireUser(request);
  return Response.json(await push(user.id, await request.json(), supabaseSyncBackend));
});
