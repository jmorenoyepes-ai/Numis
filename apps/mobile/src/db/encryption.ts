/*
 * Local database encryption (RNF-10, docs/08 › Datos en el celular).
 *
 * - APK (built with `useSQLCipher`): the data lives in `numis-secure.db`, encrypted with a
 *   random 256-bit key kept in SecureStore (Keystore/Keychain). `PRAGMA cipher_version`
 *   answering is how we know SQLCipher is there.
 * - Expo Go or an APK without SQLCipher: the plain `numis.db`, as before (development only).
 * - First start with SQLCipher on a phone that already had data: the plain file is copied into
 *   the encrypted one with `sqlcipher_export`, then deleted. If the app closes halfway, the
 *   next start does it again from the beginning (the plain file is deleted last).
 *
 * The flow takes its native pieces as `EncryptionDeps`, so it is tested without a phone.
 */

export const PLAIN_DB = 'numis.db';
export const SECURE_DB = 'numis-secure.db';
export const KEY_ITEM = 'numis.db-key';
export const MIGRATED_ITEM = 'numis.db-encrypted';

/** The few calls of an expo-sqlite connection this flow uses. */
export interface CipherClient {
  execSync(sql: string): void;
  getFirstSync<T>(sql: string): T | null;
  closeSync(): void;
  readonly databasePath: string;
}

export interface EncryptionDeps<C extends CipherClient> {
  open(name: string): C;
  /** Deletes the file if it exists; never throws. */
  remove(name: string): void;
  secureGet(item: string): Promise<string | null>;
  secureSet(item: string, value: string): Promise<void>;
  /** 32 random bytes from a cryptographic source, as 64 hex characters. */
  randomKeyHex(): string;
}

/** `PRAGMA key` value for a raw key (no slow key derivation at every start). */
export const rawKey = (hex: string) => `"x'${hex}'"`;

export function hasCipher(client: CipherClient): boolean {
  try {
    return client.getFirstSync<{ cipher_version?: string }>('PRAGMA cipher_version')?.cipher_version !== undefined;
  } catch {
    return false;
  }
}

function hasTables(client: CipherClient): boolean {
  return (client.getFirstSync<{ n: number }>("SELECT count(*) AS n FROM sqlite_master WHERE type = 'table'")?.n ?? 0) > 0;
}

async function keyHex<C extends CipherClient>(deps: EncryptionDeps<C>): Promise<string> {
  const saved = await deps.secureGet(KEY_ITEM);
  if (saved && /^[0-9a-f]{64}$/.test(saved)) return saved;
  const created = deps.randomKeyHex();
  if (!/^[0-9a-f]{64}$/.test(created)) throw new Error('Llave de cifrado inválida');
  await deps.secureSet(KEY_ITEM, created);
  return created;
}

function openSecure<C extends CipherClient>(deps: EncryptionDeps<C>, key: string): C {
  const client = deps.open(SECURE_DB);
  client.execSync(`PRAGMA key = ${rawKey(key)};`);
  // Fails here ("file is not a database") if the key is wrong, instead of later in a query.
  client.getFirstSync('SELECT count(*) FROM sqlite_master');
  return client;
}

/** Returns the open connection to use, encrypted whenever SQLCipher is available. */
export async function openAppDatabase<C extends CipherClient>(deps: EncryptionDeps<C>): Promise<{ client: C; encrypted: boolean }> {
  const probe = deps.open(':memory:');
  const cipher = hasCipher(probe);
  probe.closeSync();
  if (!cipher) return { client: deps.open(PLAIN_DB), encrypted: false };

  const key = await keyHex(deps);
  if ((await deps.secureGet(MIGRATED_ITEM)) === '1') return { client: openSecure(deps, key), encrypted: true };

  // First encrypted start: move what the plain file has, if anything.
  deps.remove(SECURE_DB); // half-done earlier attempt
  const plain = deps.open(PLAIN_DB);
  if (hasTables(plain)) {
    const target = plain.databasePath.replace(/[^/\\]+$/, SECURE_DB).replace(/'/g, "''");
    plain.execSync(`ATTACH DATABASE '${target}' AS encrypted KEY ${rawKey(key)};`);
    plain.execSync("SELECT sqlcipher_export('encrypted');");
    plain.execSync('DETACH DATABASE encrypted;');
  }
  plain.closeSync();
  const client = openSecure(deps, key);
  await deps.secureSet(MIGRATED_ITEM, '1');
  deps.remove(PLAIN_DB);
  return { client, encrypted: true };
}
