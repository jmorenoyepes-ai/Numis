import { after } from 'next/server';
import { movementNotices, notifyMovements } from '@/features/notify/notify';
import { supabaseNotifyBackend } from '@/features/notify/supabase-backend';
import { push } from '@/features/sync/sync';
import { supabaseSyncBackend } from '@/features/sync/supabase-backend';
import { requireUser } from '@/lib/auth';
import { withErrors } from '@/lib/http';
import { mailer } from '@/lib/mailer';

/** POST /api/v1/sync/push (RF-SYNC-01, RF-SYNC-04). New incomes and recurring charges are emailed (HU-91). */
export const POST = withErrors(async (request: Request) => {
  const user = await requireUser(request);
  const body: unknown = await request.json();
  const response = await push(user.id, body, supabaseSyncBackend);
  // After answering: the phone never waits for an email.
  const notices = movementNotices(body, response.results, new Date());
  if (notices.length > 0) after(() => notifyMovements(user.id, notices, supabaseNotifyBackend, mailer()));
  return Response.json(response);
});
