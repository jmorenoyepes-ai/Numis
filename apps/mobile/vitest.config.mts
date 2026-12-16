import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// Tests for the data layer (db, repos, sync): they run in Node with node:sqlite (docs/14).
export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
    // The cases with 500–2.000 rows are slower on the CI machines (docs/06 › caso 8).
    testTimeout: 30_000,
    server: { deps: { inline: ['drizzle-orm'] } },
  },
});
