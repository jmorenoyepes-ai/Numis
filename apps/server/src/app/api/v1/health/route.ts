import { connection } from 'next/server';
import type { HealthResponse } from '@numis/shared';
import { withErrors } from '@/lib/http';
import { API_VERSION } from '@/lib/version';

/** GET /api/v1/health — docs/07 › Salud. */
export const GET = withErrors(async () => {
  // Se responde en cada petición (no se prerenderiza) para que sirva como chequeo real.
  await connection();
  const body: HealthResponse = { ok: true, version: API_VERSION };
  return Response.json(body);
});
