import { defineConfig } from 'vitest/config';

// Fixed time zone so week/month boundaries are deterministic in every machine and in CI.
process.env.TZ = 'America/Bogota';

export default defineConfig({
  test: {
    include: ['src/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: ['src/**/*.test.ts', 'src/index.ts', 'src/schemas/index.ts'],
      thresholds: { lines: 90, functions: 90, branches: 90, statements: 90 },
    },
  },
});
