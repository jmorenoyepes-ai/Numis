import { startBankLink } from '@/features/bank/bank';
import { bankDeps } from '@/features/bank/supabase-backend';
import { requireUser } from '@/lib/auth';
import { withErrors } from '@/lib/http';

/** POST /api/v1/bank-links (HU-92, RF-BANK-01/02): simulated bank form → code by email. */
export const POST = withErrors(async (request: Request) => {
  const user = await requireUser(request);
  return Response.json(await startBankLink(user.id, await request.json(), bankDeps()), { status: 201 });
});
