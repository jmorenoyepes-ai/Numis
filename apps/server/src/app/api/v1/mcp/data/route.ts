import { supabaseSyncBackend } from '@/features/sync/supabase-backend';
import { supabaseTokenBackend } from '@/features/tokens/supabase-backend';
import { requireTokenUser } from '@/features/tokens/tokens';
import { webData } from '@/features/web/web';
import { withErrors } from '@/lib/http';
import { authRateLimit, clientIp } from '@/lib/rate-limit';

/**
 * GET /api/v1/mcp/data (HU-81): the same data as the web panel, read with a personal token
 * (`Authorization: Bearer nmx_…`). Read only. The MCP server computes the answers with shared/calc.
 */
export const GET = withErrors(async (request: Request) => {
  const userId = await requireTokenUser(request, supabaseTokenBackend).catch((error: unknown) => {
    // Wrong tokens count against the same per-IP limit as logins.
    authRateLimit(clientIp(request));
    throw error;
  });
  return Response.json(await webData(userId, supabaseSyncBackend), { headers: { 'cache-control': 'no-store' } });
});
