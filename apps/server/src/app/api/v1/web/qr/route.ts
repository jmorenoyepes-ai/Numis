import { startQrLink } from '@/features/qr/qr';
import { qrDeps } from '@/features/qr/supabase-backend';
import { withErrors } from '@/lib/http';
import { clientIp, createRateLimiter } from '@/lib/rate-limit';
import { jsonWithCookies, qrCookie, requireSameOrigin } from '@/lib/web-session';

/** 20 QR per IP every 10 minutes (a QR lasts 3). */
const qrLimit = createRateLimiter(20);

/** POST /api/v1/web/qr (HU-93): a new sign-in QR for this browser. */
export const POST = withErrors(async (request: Request) => {
  requireSameOrigin(request);
  qrLimit(clientIp(request));
  const { browserSecret, ...body } = await startQrLink(request.headers.get('user-agent'), qrDeps());
  return jsonWithCookies(body, [qrCookie(request, body.linkId, browserSecret)], { status: 201 });
});
