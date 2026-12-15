import { defineConfig } from 'drizzle-kit';

// Generates the SQL migrations of the local database from src/db/schema.ts.
// `pnpm db:generate` also bundles them into src/db/migrations/index.ts for the app.
export default defineConfig({
  dialect: 'sqlite',
  schema: './src/db/schema.ts',
  out: './src/db/migrations',
});
