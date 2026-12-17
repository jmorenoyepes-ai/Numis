import { describe, expect, it } from 'vitest';
import { KEY_ITEM, MIGRATED_ITEM, openAppDatabase, PLAIN_DB, SECURE_DB, type CipherClient, type EncryptionDeps } from './encryption';

const KEY = 'ab'.repeat(32);

/** Fake files: each name has tables or not; `sql` records every statement run. */
function world({ cipher, plainTables = false, migrated = false, key = null }: { cipher: boolean; plainTables?: boolean; migrated?: boolean; key?: string | null }) {
  const files = new Map<string, { tables: boolean }>();
  if (plainTables) files.set(PLAIN_DB, { tables: true });
  const secure = new Map<string, string>();
  if (key) secure.set(KEY_ITEM, key);
  if (migrated) {
    secure.set(MIGRATED_ITEM, '1');
    files.set(SECURE_DB, { tables: true });
  }
  const sql: string[] = [];
  const removed: string[] = [];

  class Client implements CipherClient {
    constructor(readonly name: string) {}
    get databasePath() {
      return `/data/app/SQLite/${this.name}`;
    }
    execSync(s: string) {
      sql.push(`${this.name}: ${s}`);
      if (s.startsWith('ATTACH')) files.set(SECURE_DB, { tables: files.get(PLAIN_DB)?.tables ?? false });
    }
    getFirstSync<T>(s: string): T | null {
      if (s === 'PRAGMA cipher_version') return (cipher ? { cipher_version: '4.6.1' } : null) as T | null;
      if (s.includes('sqlite_master')) return { n: files.get(this.name)?.tables ? 3 : 0 } as T;
      return null;
    }
    closeSync() {}
  }

  const deps: EncryptionDeps<Client> = {
    open: (name) => {
      if (name !== ':memory:' && !files.has(name)) files.set(name, { tables: false });
      return new Client(name);
    },
    remove: (name) => {
      removed.push(name);
      files.delete(name);
    },
    secureGet: async (item) => secure.get(item) ?? null,
    secureSet: async (item, value) => void secure.set(item, value),
    randomKeyHex: () => KEY,
  };
  return { deps, files, secure, sql, removed };
}

describe('local database encryption (RNF-10)', () => {
  it('uses the plain file where there is no SQLCipher (Expo Go) and creates no key', async () => {
    const w = world({ cipher: false });
    const res = await openAppDatabase(w.deps);
    expect(res).toMatchObject({ encrypted: false, client: { name: PLAIN_DB } });
    expect(w.secure.size).toBe(0);
  });

  it('a new install opens the encrypted file with a new random key kept in SecureStore', async () => {
    const w = world({ cipher: true });
    const res = await openAppDatabase(w.deps);
    expect(res).toMatchObject({ encrypted: true, client: { name: SECURE_DB } });
    expect(w.secure.get(KEY_ITEM)).toBe(KEY);
    expect(w.secure.get(MIGRATED_ITEM)).toBe('1');
    expect(w.sql).toContain(`${SECURE_DB}: PRAGMA key = "x'${KEY}'";`);
    expect(w.sql.some((s) => s.includes('sqlcipher_export'))).toBe(false);
    expect(w.files.has(PLAIN_DB)).toBe(false);
  });

  it('moves the data of an old plain file into the encrypted one, then deletes the plain one', async () => {
    const w = world({ cipher: true, plainTables: true });
    await openAppDatabase(w.deps);
    expect(w.sql).toEqual(
      expect.arrayContaining([
        `${PLAIN_DB}: ATTACH DATABASE '/data/app/SQLite/${SECURE_DB}' AS encrypted KEY "x'${KEY}'";`,
        `${PLAIN_DB}: SELECT sqlcipher_export('encrypted');`,
      ]),
    );
    expect(w.files.get(SECURE_DB)?.tables).toBe(true);
    expect(w.files.has(PLAIN_DB)).toBe(false);
    // the plain file goes only after the migration is marked as done
    expect(w.removed.at(-1)).toBe(PLAIN_DB);
  });

  it('later starts reuse the saved key and do not migrate again', async () => {
    const w = world({ cipher: true, migrated: true, key: KEY });
    w.deps.randomKeyHex = () => {
      throw new Error('should not create another key');
    };
    const res = await openAppDatabase(w.deps);
    expect(res).toMatchObject({ encrypted: true, client: { name: SECURE_DB } });
    expect(w.sql.some((s) => s.includes('ATTACH'))).toBe(false);
  });

  it('a migration cut in half starts again from a clean encrypted file', async () => {
    const w = world({ cipher: true, plainTables: true, key: KEY });
    w.files.set(SECURE_DB, { tables: false }); // left by the interrupted attempt
    await openAppDatabase(w.deps);
    expect(w.removed[0]).toBe(SECURE_DB);
    expect(w.files.get(SECURE_DB)?.tables).toBe(true);
  });

  it('rejects a broken random key instead of encrypting with it', async () => {
    const w = world({ cipher: true });
    w.deps.randomKeyHex = () => 'corta';
    await expect(openAppDatabase(w.deps)).rejects.toThrow('Llave de cifrado inválida');
  });
});
