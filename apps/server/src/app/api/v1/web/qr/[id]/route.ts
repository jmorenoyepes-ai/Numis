import { pollQrLink } from '@/features/qr/qr';
import { qrDeps } from '@/features/qr/supabase-backend';
import { withErrors } from '@/lib/http';
import {
  jsonWithCookies,
  qrCookie,
  qrCookieName,
  readCookie,
  sessionCookies,
} from '@/lib/web-session';

/**
 * GET /api/v1/web/qr/:id (HU-93): the browser asks every 2 s how its QR is going. When the
 * phone approves, this answer carries the session cookies (once) and the QR cookie is cleared.
 */
export const GET = withErrors(
  async (request: Request, context: { params: Promise<{ id: string }> }) => {
    const { id } = await context.params;
    const result = await pollQrLink(id, readCookie(request, qrCookieName(id)), qrDeps());
    const cookies = result.session
      ? [...sessionCookies(request, result.session), qrCookie(request, id, '', 0)]
      : [];
    return jsonWithCookies({ status: result.status }, cookies, {
      headers: { 'cache-control': 'no-store' },
    });
  },
);
