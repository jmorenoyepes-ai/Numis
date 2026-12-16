import { pull } from '@/features/sync/sync';
import { supabaseSyncBackend } from '@/features/sync/supabase-backend';
import { requireUser } from '@/lib/auth';
import { withErrors } from '@/lib/http';

/** GET /api/v1/sync/pull?cursor=N&limit=500 (RF-SYNC-03) */
export const GET = withErrors(async (request: Request) => {
  const user = await requireUser(request);
  const params = new URL(request.url).searchParams;
  return Response.json(await pull(user.id, { cursor: params.get('cursor'), limit: params.get('limit') }, supabaseSyncBackend));
});
