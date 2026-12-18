import { claimQrLink } from '@/features/qr/qr';
import { qrDeps } from '@/features/qr/supabase-backend';
import { requireUser } from '@/lib/auth';
import { withErrors } from '@/lib/http';

/** POST /api/v1/qr-links/claim (HU-93): the phone scanned the web QR or typed its code. */
export const POST = withErrors(async (request: Request) => {
  const user = await requireUser(request);
  return Response.json(await claimQrLink(user.id, await request.json(), qrDeps()));
});
