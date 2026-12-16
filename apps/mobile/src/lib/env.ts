import { z } from 'zod';

/**
 * Public config of the app (Expo inlines EXPO_PUBLIC_* at build time, so each one
 * must be written out literally). Copy apps/mobile/.env.example to .env.local.
 * Never put the Supabase secret key here: everything in the app is readable.
 */
const schema = z.object({
  apiUrl: z.url(),
  supabaseUrl: z.url(),
  supabasePublishableKey: z.string().startsWith('sb_publishable_'),
});

let cached: z.infer<typeof schema> | null = null;

export function appEnv(): z.infer<typeof schema> {
  cached ??= schema.parse({
    apiUrl: process.env.EXPO_PUBLIC_API_URL,
    supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL,
    supabasePublishableKey: process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  });
  return cached;
}
