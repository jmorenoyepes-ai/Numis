import { defineConfig } from 'vitest/config';

// Fixed time zone so week/month boundaries are deterministic in every machine and in CI.
process.env.TZ = 'America/Bogota';

export default defineConfig({ test: { include: ['src/**/*.test.ts'] } });
