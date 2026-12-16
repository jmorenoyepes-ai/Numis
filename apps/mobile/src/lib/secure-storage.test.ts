import { beforeEach, describe, expect, it, vi } from 'vitest';

const store = new Map<string, string>();
vi.mock('expo-secure-store', () => ({
  AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 0,
  getItemAsync: async (k: string) => store.get(k) ?? null,
  setItemAsync: async (k: string, v: string) => void store.set(k, v),
  deleteItemAsync: async (k: string) => void store.delete(k),
}));

const { secureStorage } = await import('./secure-storage');

beforeEach(() => store.clear());

describe('secureStorage (RNF-07)', () => {
  it('keeps short values as they are', async () => {
    await secureStorage.setItem('k', 'hola');
    expect(store.get('k')).toBe('hola');
    expect(await secureStorage.getItem('k')).toBe('hola');
  });

  it('splits a session bigger than SecureStore allows and joins it back', async () => {
    const session = JSON.stringify({ access_token: 'x'.repeat(5000), user: { id: 'u' } });
    await secureStorage.setItem('sb-auth', session);
    expect([...store.values()].every((v) => v.length <= 1800)).toBe(true);
    expect(await secureStorage.getItem('sb-auth')).toBe(session);
  });

  it('leaves no chunks behind when a value shrinks or is removed', async () => {
    await secureStorage.setItem('k', 'y'.repeat(4000));
    await secureStorage.setItem('k', 'corto');
    expect([...store.keys()]).toEqual(['k']);
    await secureStorage.setItem('k', 'y'.repeat(4000));
    await secureStorage.removeItem('k');
    expect(store.size).toBe(0);
  });

  it('returns null for a missing key or a half-written value', async () => {
    expect(await secureStorage.getItem('nada')).toBeNull();
    await secureStorage.setItem('k', 'z'.repeat(4000));
    store.delete('k.1');
    expect(await secureStorage.getItem('k')).toBeNull();
  });
});
