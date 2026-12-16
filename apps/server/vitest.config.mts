import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  test: {
    include: ['src/**/*.test.ts', 'supabase/**/*.test.ts'],
    environment: 'node',
    // PGlite (Postgres in WASM) starts slowly on the CI machines; the 2.000-row cases too.
    testTimeout: 30_000,
    hookTimeout: 60_000,
  },
});
