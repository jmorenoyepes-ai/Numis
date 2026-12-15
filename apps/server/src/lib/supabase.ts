import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { serverEnv } from './env';

let admin: SupabaseClient | undefined;

/**
 * Client with the secret (service_role) key. It bypasses RLS, so every query made
 * with it MUST filter by the user id taken from the token (docs/08 › Servidor).
 */
export function supabaseAdmin(): SupabaseClient {
  if (!admin) {
    const env = serverEnv();
    admin = createClient(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return admin;
}
