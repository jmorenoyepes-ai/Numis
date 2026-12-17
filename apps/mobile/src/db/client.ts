import { requireOptionalNativeModule } from 'expo';
import { deleteDatabaseSync, openDatabaseSync, type SQLiteDatabase } from 'expo-sqlite';
import { secureStorage } from '@/lib/secure-storage';
import { createDb, type Db } from './database';
import { openAppDatabase, type EncryptionDeps } from './encryption';

let opening: Promise<Db> | null = null;

type Crypto = typeof import('expo-crypto');
/* eslint-disable @typescript-eslint/no-require-imports -- only needed when SQLCipher is there (a new APK, which has it) */
const crypto = () => (requireOptionalNativeModule('ExpoCrypto') ? (require('expo-crypto') as Crypto) : null);
/* eslint-enable @typescript-eslint/no-require-imports */

const deps: EncryptionDeps<SQLiteDatabase> = {
  open: (name) => openDatabaseSync(name, { enableChangeListener: true }),
  remove: (name) => {
    try {
      deleteDatabaseSync(name);
    } catch {
      // did not exist
    }
  },
  secureGet: (item) => secureStorage.getItem(item),
  secureSet: (item, value) => secureStorage.setItem(item, value),
  randomKeyHex: () => {
    const c = crypto();
    if (!c) throw new Error('expo-crypto no está en esta APK');
    return Array.from(c.getRandomBytes(32), (b) => b.toString(16).padStart(2, '0')).join('');
  },
};

/**
 * Opens the app database once (encrypted with SQLCipher in the APK, see `encryption.ts`; WAL
 * mode; migrations applied). Safe to call many times.
 */
export function getDb(): Promise<Db> {
  opening ??= (async () => {
    const { client } = await openAppDatabase(deps);
    client.execSync('PRAGMA journal_mode = WAL;');
    return createDb(client);
  })();
  return opening;
}
