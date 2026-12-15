import { openDatabaseSync } from 'expo-sqlite';
import { createDb, type Db } from './database';

const DB_NAME = 'numis.db';
let opening: Promise<Db> | null = null;

/** Opens the app database once (WAL mode, migrations applied). Safe to call many times. */
export function getDb(): Promise<Db> {
  opening ??= (async () => {
    const client = openDatabaseSync(DB_NAME, { enableChangeListener: true });
    client.execSync('PRAGMA journal_mode = WAL;');
    return createDb(client);
  })();
  return opening;
}
