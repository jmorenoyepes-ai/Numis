import { decideQrLink } from '@/features/qr/qr';
import { qrDeps } from '@/features/qr/supabase-backend';
import { requireUser } from '@/lib/auth';
import { withErrors } from '@/lib/http';

/** POST /api/v1/qr-links/decide (HU-93): the phone approves or rejects the browser. */
export const POST = withErrors(async (request: Request) => {
  const user = await requireUser(request);
  return Response.json(await decideQrLink(user.id, await request.json(), qrDeps()));
});
