import { sendRecurringReminders } from '@/features/notify/notify';
import { supabaseNotifyBackend } from '@/features/notify/supabase-backend';
import { ApiHttpError, withErrors } from '@/lib/http';
import { mailer } from '@/lib/mailer';

/**
 * GET /api/v1/cron/recordatorios (RF-MAIL-02): Vercel Cron calls it once a day (vercel.json,
 * 13:00 UTC = 8 a. m. en Colombia) with `Authorization: Bearer $CRON_SECRET`.
 */
export const GET = withErrors(async (request: Request) => {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    throw new ApiHttpError(401, 'UNAUTHORIZED', 'Solo para el cron de Vercel');
  }
  const sent = await sendRecurringReminders(supabaseNotifyBackend, mailer(), new Date());
  return Response.json({ sent });
});
