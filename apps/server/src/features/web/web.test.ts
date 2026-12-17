import { newId, type PushResult, type SyncChange } from '@numis/shared';
import { describe, expect, it } from 'vitest';
import type { SyncBackend } from '@/features/sync/sync';
import { ApiHttpError } from '@/lib/http';
import {
  ACCESS_COOKIE,
  clearSessionCookies,
  readCookie,
  REFRESH_COOKIE,
  requireSameOrigin,
  requireWebUser,
  sessionCookies,
} from '@/lib/web-session';
import { webChanges, webData } from './web';

const userId = newId();
const at = '2026-12-15T17:30:00.000Z';
let version = 0;
const base = () => ({
  user_id: userId,
  created_at: at,
  updated_at: at,
  deleted_at: null,
  server_version: ++version,
});
const pocket = (over: Record<string, unknown> = {}) => ({
  id: newId(),
  name: 'Nequi',
  kind: 'digital_wallet',
  icon: 'Wallet',
  color: '#396354',
  initial_balance: 100_000,
  include_in_total: true,
  sort_order: 0,
  archived_at: null,
  ...base(),
  ...over,
});

function fakeBackend(rows: SyncChange[] = []) {
  const received: SyncChange[] = [];
  const backend: SyncBackend = {
    async push(_user, changes) {
      received.push(...changes);
      return changes.map((c, i): PushResult => ({
        id: c.row.id,
        status: 'accepted',
        serverVersion: 100 + i,
      }));
    },
    async pull(_user, cursor, limit) {
      return rows.filter((r) => Number(r.row.server_version) > cursor).slice(0, limit);
    },
  };
  return { backend, received };
}

describe('datos de la web (HU-71)', () => {
  it('trae todo por páginas y deja por fuera lo borrado', async () => {
    const rows: SyncChange[] = Array.from({ length: 1200 }, (_, i) => ({
      table: 'pockets',
      row: pocket({ sort_order: i, deleted_at: i === 5 ? at : null }) as SyncChange['row'],
    }));
    const data = await webData(userId, fakeBackend(rows).backend);
    expect(data.pockets).toHaveLength(1199);
    expect(data.pockets[0]?.sort_order).toBe(0);
  });
});

describe('cambios desde la web (HU-72)', () => {
  const now = new Date('2026-12-17T15:00:00.000Z');

  it('pone el usuario de la sesión y la hora del servidor, nunca los del cuerpo', async () => {
    const { backend, received } = fakeBackend();
    const row = pocket({ user_id: newId(), updated_at: '2030-01-01T00:00:00.000Z' });
    const { results } = await webChanges(
      userId,
      { changes: [{ table: 'pockets', row }] },
      backend,
      now,
    );
    expect(results[0]?.status).toBe('accepted');
    expect(received[0]?.row).toMatchObject({
      user_id: userId,
      updated_at: now.toISOString(),
      created_at: at,
    });
  });

  it('una fila inválida responde 400 con el motivo', async () => {
    const row = pocket({ initial_balance: -5 });
    await expect(
      webChanges(userId, { changes: [{ table: 'pockets', row }] }, fakeBackend().backend, now),
    ).rejects.toMatchObject({
      status: 400,
      message: expect.stringContaining('initial_balance'),
    });
  });

  it('no deja escribir tablas que la web no maneja', async () => {
    await expect(
      webChanges(
        userId,
        { changes: [{ table: 'profiles', row: { id: userId } }] },
        fakeBackend().backend,
        now,
      ),
    ).rejects.toThrow();
  });
});

describe('sesión web (HU-70)', () => {
  const request = (headers: Record<string, string> = {}) =>
    new Request('https://numis.test/api/v1/web/data', { headers });
  const session = { access_token: 'acc', refresh_token: 'ref', expires_at: 2_000 };

  it('las cookies son httpOnly, Lax y Secure en https', () => {
    const [access, refresh] = sessionCookies(request(), session, 1_000_000);
    expect(access).toBe(
      `${ACCESS_COOKIE}=acc; Path=/; HttpOnly; SameSite=Lax; Max-Age=1000; Secure`,
    );
    expect(refresh).toContain(`${REFRESH_COOKIE}=ref`);
    expect(clearSessionCookies(request())[0]).toContain('Max-Age=0');
  });

  it('lee la cookie y si el token venció lo renueva', async () => {
    const verify = async (token: string) =>
      token === 'nuevo' ? { id: userId, email: null } : null;
    const auth = {
      refreshSession: async (rt: string) =>
        rt === 'ref' ? { userId, session: { ...session, access_token: 'nuevo' } } : null,
    };
    const req = request({ cookie: `${ACCESS_COOKIE}=viejo; ${REFRESH_COOKIE}=ref` });
    expect(readCookie(req, REFRESH_COOKIE)).toBe('ref');
    const { user, setCookies } = await requireWebUser(req, auth, verify);
    expect(user.id).toBe(userId);
    expect(setCookies[0]).toContain(`${ACCESS_COOKIE}=nuevo`);
  });

  it('sin cookies válidas responde 401', async () => {
    const auth = { refreshSession: async () => null };
    await expect(requireWebUser(request(), auth, async () => null)).rejects.toMatchObject({
      status: 401,
    });
  });

  it('rechaza escrituras que vienen de otro sitio', () => {
    expect(() => requireSameOrigin(request({ origin: 'https://malo.example' }))).toThrow(
      ApiHttpError,
    );
    expect(() => requireSameOrigin(request({ origin: 'https://numis.test' }))).not.toThrow();
  });
});
