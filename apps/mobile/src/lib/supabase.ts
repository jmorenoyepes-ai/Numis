import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AppState } from 'react-native';
import { appEnv } from './env';
import { secureStorage } from './secure-storage';

let client: SupabaseClient | null = null;

/**
 * Supabase client of the app, used ONLY for the session: it keeps the tokens in
 * SecureStore and refreshes them by itself (docs/08 › Sesión). Data goes through
 * SQLite and the sync engine, never through this client (CLAUDE.md, regla 1).
 */
export function supabase(): SupabaseClient {
  if (client) return client;
  const env = appEnv();
  client = createClient(env.supabaseUrl, env.supabasePublishableKey, {
    auth: { storage: secureStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
  });
  // Refresh tokens only while the app is open (Supabase's recommendation for React Native).
  AppState.addEventListener('change', (state) => {
    if (state === 'active') void client?.auth.startAutoRefresh();
    else void client?.auth.stopAutoRefresh();
  });
  return client;
}

/** Current access token for API calls (null without session). Refreshes it if it expired. */
export async function accessToken(): Promise<string | null> {
  const { data } = await supabase().auth.getSession();
  return data.session?.access_token ?? null;
}
