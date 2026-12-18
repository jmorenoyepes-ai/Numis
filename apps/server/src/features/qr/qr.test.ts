import { newId } from '@numis/shared';
import { describe, expect, it } from 'vitest';
import { ApiHttpError } from '@/lib/http';
import {
  claimQrLink,
  decideQrLink,
  pollQrLink,
  startQrLink,
  type QrBackend,
  type QrDeps,
  type QrLinkRow,
} from './qr';

const CHROME =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36';

function setup() {
  const links = new Map<string, QrLinkRow>();
  const sessions: string[] = [];
  let clock = new Date('2026-12-19T15:00:00.000Z');
  const backend: QrBackend = {
    insertLink: async (row) => void links.set(row.id, { ...row }),
    findById: async (id) => (links.has(id) ? { ...links.get(id)! } : null),
    findByTokenHash: async (h) => [...links.values()].find((l) => l.token_hash === h) ?? null,
    findPendingByCode: async (code, nowIso) =>
      [...links.values()].find(
        (l) => l.code === code && l.status === 'pending' && l.expires_at > nowIso,
      ) ?? null,
    updateIf: async (id, from, patch) => {
      const row = links.get(id);
      if (!row || row.status !== from) return false;
      links.set(id, { ...row, ...patch });
      return true;
    },
    createSession: async (userId) => {
      sessions.push(userId);
      return { access_token: `at-${userId}`, refresh_token: 'rt', expires_at: 1 };
    },
  };
  const deps: QrDeps = { backend, now: () => clock };
  return {
    deps,
    links,
    sessions,
    advance: (ms: number) => void (clock = new Date(clock.getTime() + ms)),
  };
}

async function fails(promise: Promise<unknown>, status: number) {
  const error = await promise.then(() => null).catch((e: unknown) => e);
  expect(error).toBeInstanceOf(ApiHttpError);
  expect((error as ApiHttpError).status).toBe(status);
}

describe('entrar a la web con el QR del celular (HU-93)', () => {
  it('escanear, confirmar y la web recibe la sesión una sola vez', async () => {
    const { deps, links, sessions } = setup();
    const user = newId();
    const qr = await startQrLink(CHROME, deps);
    expect(qr.token).toMatch(/^[A-Za-z0-9_-]{32}$/);
    expect(qr.code).toMatch(/^\d{6}$/);
    // Only hashes are stored.
    expect(JSON.stringify([...links.values()])).not.toContain(qr.token);
    expect(JSON.stringify([...links.values()])).not.toContain(qr.browserSecret);

    expect((await pollQrLink(qr.linkId, qr.browserSecret, deps)).status).toBe('pending');
    const claim = await claimQrLink(user, { token: qr.token }, deps);
    expect(claim).toMatchObject({ linkId: qr.linkId, code: qr.code, browser: 'Chrome en Windows' });
    expect((await pollQrLink(qr.linkId, qr.browserSecret, deps)).status).toBe('scanned');

    expect(await decideQrLink(user, { linkId: qr.linkId, approve: true }, deps)).toEqual({
      status: 'approved',
    });
    const done = await pollQrLink(qr.linkId, qr.browserSecret, deps);
    expect(done.status).toBe('approved');
    expect(done.session?.access_token).toBe(`at-${user}`);
    // A second look does not hand out another session.
    expect((await pollQrLink(qr.linkId, qr.browserSecret, deps)).status).toBe('expired');
    expect(sessions).toEqual([user]);
  });

  it('el código de 6 dígitos sirve igual que el QR', async () => {
    const { deps } = setup();
    const qr = await startQrLink(CHROME, deps);
    const claim = await claimQrLink(newId(), { code: qr.code }, deps);
    expect(claim.linkId).toBe(qr.linkId);
  });

  it('sin el secreto del navegador nadie más recibe la sesión', async () => {
    const { deps } = setup();
    const user = newId();
    const qr = await startQrLink(CHROME, deps);
    await claimQrLink(user, { token: qr.token }, deps);
    await decideQrLink(user, { linkId: qr.linkId, approve: true }, deps);
    await fails(pollQrLink(qr.linkId, null, deps), 404);
    await fails(pollQrLink(qr.linkId, 'otro-secreto', deps), 404);
    // The real browser still gets it.
    expect((await pollQrLink(qr.linkId, qr.browserSecret, deps)).status).toBe('approved');
  });

  it('"No fui yo" deja a la web sin sesión', async () => {
    const { deps, sessions } = setup();
    const user = newId();
    const qr = await startQrLink(CHROME, deps);
    await claimQrLink(user, { token: qr.token }, deps);
    expect(await decideQrLink(user, { linkId: qr.linkId, approve: false }, deps)).toEqual({
      status: 'rejected',
    });
    expect((await pollQrLink(qr.linkId, qr.browserSecret, deps)).status).toBe('rejected');
    await fails(decideQrLink(user, { linkId: qr.linkId, approve: true }, deps), 404);
    expect(sessions).toEqual([]);
  });

  it('un QR ya escaneado no lo puede usar otro celular, ni confirmar otra cuenta', async () => {
    const { deps } = setup();
    const qr = await startQrLink(CHROME, deps);
    const owner = newId();
    await claimQrLink(owner, { token: qr.token }, deps);
    await fails(claimQrLink(newId(), { token: qr.token }, deps), 404);
    await fails(decideQrLink(newId(), { linkId: qr.linkId, approve: true }, deps), 404);
  });

  it('vence a los 3 minutos', async () => {
    const { deps, advance } = setup();
    const qr = await startQrLink(CHROME, deps);
    advance(3 * 60 * 1000);
    await fails(claimQrLink(newId(), { token: qr.token }, deps), 410);
    expect((await pollQrLink(qr.linkId, qr.browserSecret, deps)).status).toBe('expired');

    const late = await startQrLink(CHROME, deps);
    const user = newId();
    await claimQrLink(user, { token: late.token }, deps);
    advance(3 * 60 * 1000);
    await fails(decideQrLink(user, { linkId: late.linkId, approve: true }, deps), 410);
  });

  it('rechaza un QR que no es de Numis', async () => {
    const { deps } = setup();
    await expect(claimQrLink(newId(), { token: 'corto' }, deps)).rejects.toThrow();
    await fails(claimQrLink(newId(), { token: 'A'.repeat(32) }, deps), 404);
  });
});
