import { verifyBankLink } from '@/features/bank/bank';
import { bankDeps } from '@/features/bank/supabase-backend';
import { requireUser } from '@/lib/auth';
import { withErrors } from '@/lib/http';

/** POST /api/v1/bank-links/verify (HU-92, RF-BANK-02/03): checks the code and connects the pocket. */
export const POST = withErrors(async (request: Request) => {
  const user = await requireUser(request);
  return Response.json(await verifyBankLink(user.id, await request.json(), bankDeps()));
});
