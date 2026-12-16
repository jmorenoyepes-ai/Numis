import * as SecureStore from 'expo-secure-store';

/**
 * Storage for supabase-js backed by Keychain/Keystore (RNF-07: tokens only here).
 * SecureStore warns above ~2 KB per value and a Supabase session is bigger, so long
 * values are split into chunks: `key` holds the chunk count, `key.0`, `key.1`… the text.
 */
const CHUNK = 1800;
const options: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
};
const PREFIX = 'chunks:';

async function removeChunks(key: string, count: number) {
  for (let i = 0; i < count; i++) await SecureStore.deleteItemAsync(`${key}.${i}`, options);
}

async function chunkCount(key: string): Promise<number> {
  const head = await SecureStore.getItemAsync(key, options);
  return head?.startsWith(PREFIX) ? Number(head.slice(PREFIX.length)) : 0;
}

export const secureStorage = {
  async getItem(key: string): Promise<string | null> {
    const head = await SecureStore.getItemAsync(key, options);
    if (head === null || !head.startsWith(PREFIX)) return head;
    const parts: string[] = [];
    for (let i = 0; i < Number(head.slice(PREFIX.length)); i++) {
      const part = await SecureStore.getItemAsync(`${key}.${i}`, options);
      if (part === null) return null; // incomplete write: behave as signed out rather than crash
      parts.push(part);
    }
    return parts.join('');
  },

  async setItem(key: string, value: string): Promise<void> {
    await removeChunks(key, await chunkCount(key));
    if (value.length <= CHUNK) {
      await SecureStore.setItemAsync(key, value, options);
      return;
    }
    const count = Math.ceil(value.length / CHUNK);
    for (let i = 0; i < count; i++) {
      await SecureStore.setItemAsync(`${key}.${i}`, value.slice(i * CHUNK, (i + 1) * CHUNK), options);
    }
    await SecureStore.setItemAsync(key, `${PREFIX}${count}`, options);
  },

  async removeItem(key: string): Promise<void> {
    await removeChunks(key, await chunkCount(key));
    await SecureStore.deleteItemAsync(key, options);
  },
};
