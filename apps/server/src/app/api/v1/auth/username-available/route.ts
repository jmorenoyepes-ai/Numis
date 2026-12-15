import { connection, type NextRequest } from 'next/server';
import { usernameAvailable } from '@/features/auth/auth';
import { supabaseAuthBackend } from '@/features/auth/supabase-backend';
import { withErrors } from '@/lib/http';

/** GET /api/v1/auth/username-available?u=juanito (RF-AUTH-02) */
export const GET = withErrors(async (request: NextRequest) => {
  await connection();
  return Response.json(await usernameAvailable(request.nextUrl.searchParams.get('u'), supabaseAuthBackend));
});
