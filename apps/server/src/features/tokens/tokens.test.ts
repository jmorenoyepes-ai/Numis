import { newId } from '@numis/shared';
import { describe, expect, it } from 'vitest';
import { createToken, hashToken, listTokens, MAX_ACTIVE_TOKENS, requireTokenUser, revokeToken, type TokenBackend, type TokenRow } from './tokens';

function fakeBackend() {
  const rows: TokenRow[] = [];
  const backend: TokenBackend = {
    insert: async (row) => void rows.push({ ...row, last_used_at: null, revoked_at: null }),
    listActive: async (userId) => rows.filter((r) => r.user_id === userId && r.revoked_at === null).reverse(),
    findActiveByHash: async (hash) => rows.find((r) => r.token_hash === hash && r.revoked_at === null) ?? null,
    revoke: async (userId, id, at) => {
      const row = rows.find((r) => r.id === id && r.user_id === userId && r.revoked_at === null);
      if (row) row.revoked_at = at;
      return row !== undefined;
    },
    touch: async (id, at) => {
      const row = rows.find((r) => r.id === id);
      if (row) row.last_used_at = at;
    },
  };
  return { rows, backend };
}

const userId = newId();
const bearer = (token: string) => new Request('https://numis.test/api/v1/mcp/data', { headers: { authorization: `Bearer ${token}` } });

describe('tokens personales (HU-81)', () => {
  it('el token se muestra una vez y solo se guarda su hash', async () => {
    const { rows, backend } = fakeBackend();
    const created = await createToken(userId, { name: '  Claude del PC  ' }, backend);
    expect(created.token).toMatch(/^nmx_[A-Za-z0-9_-]{43}$/);
    expect(created.name).toBe('Claude del PC');
    expect(rows[0]?.token_hash).toBe(hashToken(created.token));
    expect(JSON.stringify(rows)).not.toContain(created.token);
    expect(await listTokens(userId, backend)).toEqual([
      { id: created.id, name: 'Claude del PC', created_at: created.created_at, last_used_at: null },
    ]);
  });

  it('con el token se lee como su dueño y queda la última vez que se usó', async () => {
    const { rows, backend } = fakeBackend();
    const { token } = await createToken(userId, { name: 'Claude' }, backend);
    const now = new Date('2026-12-18T15:00:00.000Z');
    expect(await requireTokenUser(bearer(token), backend, now)).toBe(userId);
    expect(rows[0]?.last_used_at).toBe(now.toISOString());
  });

  it('revocado, mal escrito o ausente → 401', async () => {
    const { backend } = fakeBackend();
    const { id, token } = await createToken(userId, { name: 'Claude' }, backend);
    await revokeToken(userId, id, backend);
    await expect(requireTokenUser(bearer(token), backend)).rejects.toMatchObject({ status: 401 });
    await expect(requireTokenUser(bearer('nmx_inventado_pero_largo_123'), backend)).rejects.toMatchObject({ status: 401 });
    await expect(requireTokenUser(new Request('https://numis.test'), backend)).rejects.toMatchObject({ status: 401 });
  });

  it('nadie revoca el token de otro', async () => {
    const { backend } = fakeBackend();
    const { id } = await createToken(userId, { name: 'Claude' }, backend);
    await expect(revokeToken(newId(), id, backend)).rejects.toMatchObject({ status: 404 });
    await expect(revokeToken(userId, 'no-es-uuid', backend)).rejects.toMatchObject({ status: 404 });
  });

  it(`máximo ${MAX_ACTIVE_TOKENS} activos y el nombre es obligatorio`, async () => {
    const { backend } = fakeBackend();
    for (let i = 0; i < MAX_ACTIVE_TOKENS; i += 1) await createToken(userId, { name: `T${i}` }, backend);
    await expect(createToken(userId, { name: 'otro' }, backend)).rejects.toMatchObject({ status: 409, code: 'LIMIT_REACHED' });
    await expect(createToken(newId(), { name: '   ' }, backend)).rejects.toThrow();
  });
});
