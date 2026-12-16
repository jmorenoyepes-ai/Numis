import { drizzle, type ExpoSQLiteDatabase } from 'drizzle-orm/expo-sqlite/driver';
import { migrate } from 'drizzle-orm/expo-sqlite/migrator';
import type { SQLiteDatabase } from 'expo-sqlite';
import migrations from './migrations';
import * as schema from './schema';

/** The local database. Only `src/repos` and `src/sync` use it (CLAUDE.md, regla 2). */
export type Db = ExpoSQLiteDatabase<typeof schema>;

/** Wraps an expo-sqlite connection (or the Node stand-in used by tests) and runs pending migrations. */
export async function createDb(client: SQLiteDatabase): Promise<Db> {
  const db = drizzle(client, { schema });
  await migrate(db, migrations);
  return db;
}
