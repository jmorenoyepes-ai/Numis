import { newId } from '@numis/shared';
import { describe, expect, it } from 'vitest';
import { ZodError } from 'zod';
import { ApiHttpError } from '@/lib/http';
import type { MailMessage } from '@/lib/mailer';
import { startBankLink, verifyBankLink, type BankBackend, type BankDeps, type BankLinkRow } from './bank';

function setup({ configured = true, devLog }: { configured?: boolean; devLog?: (m: string) => void } = {}) {
  const userId = newId();
  const bankPocket = newId();
  const cashPocket = newId();
  const links = new Map<string, BankLinkRow>();
  const pockets = new Map<string, { kind: string; linked?: Record<string, string> }>([
    [bankPocket, { kind: 'bank' }],
    [cashPocket, { kind: 'cash' }],
  ]);
  const sent: MailMessage[] = [];
  let clock = new Date('2026-12-18T15:00:00.000Z');
  const backend: BankBackend = {
    findPocket: async (u, id) => (u === userId && pockets.has(id) ? { id, kind: pockets.get(id)?.kind ?? '' } : null),
    emailOf: async () => 'carolina@gmail.com',
    insertLink: async (row) => void links.set(row.id, { ...row }),
    findLink: async (u, id) => {
      const link = links.get(id);
      return link && link.user_id === u ? { ...link } : null;
    },
    updateLink: async (id, patch) => {
      const link = links.get(id);
      if (link) links.set(id, { ...link, ...patch });
    },
    markPocketLinked: async (_u, id, patch) => {
      const pocket = pockets.get(id);
      if (pocket) pocket.linked = patch;
    },
  };
  const deps: BankDeps = {
    backend,
    mailer: { configured, send: async (m) => void sent.push(m) },
    secret: 'secreto-de-prueba',
    now: () => clock,
    devLog,
  };
  const form = { pocketId: bankPocket, bank: 'Bancolombia', accountType: 'savings', last4: '1234', holder: 'Carolina Pérez' };
  const codeOf = (m: MailMessage | undefined) => /(\d{6})/.exec(m?.subject ?? '')?.[1] ?? '';
  return { userId, bankPocket, cashPocket, pockets, links, sent, deps, form, codeOf, tick: (ms: number) => (clock = new Date(clock.getTime() + ms)) };
}

const fails = async (promise: Promise<unknown>) => {
  try {
    await promise;
  } catch (error) {
    if (error instanceof ApiHttpError) return { status: error.status, code: error.code, message: error.message };
    if (error instanceof ZodError) return { status: 400, code: 'VALIDATION_ERROR', message: error.message };
    throw error;
  }
  throw new Error('no falló');
};

describe('conexión simulada de banco (HU-92)', () => {
  it('manda el código al correo y con él conecta el bolsillo', async () => {
    const s = setup();
    const started = await startBankLink(s.userId, s.form, s.deps);
    expect(started.emailHint).toBe('ca•••@gmail.com');
    expect(s.sent).toHaveLength(1);
    expect(s.sent[0]?.to).toBe('carolina@gmail.com');
    expect(s.sent[0]?.text).toContain('Bancolombia •••• 1234');
    expect(s.sent[0]?.text).toContain('nunca te pide la clave');
    // Only the HMAC of the code is stored, never the code nor the full account.
    const stored = [...s.links.values()][0];
    expect(stored?.code_hash).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(stored)).not.toContain(s.codeOf(s.sent[0]));

    const result = await verifyBankLink(s.userId, { linkId: started.linkId, code: s.codeOf(s.sent[0]) }, s.deps);
    expect(result).toMatchObject({ pocketId: s.bankPocket, bank_name: 'Bancolombia', account_mask: '•••• 1234' });
    expect(s.pockets.get(s.bankPocket)?.linked?.account_mask).toBe('•••• 1234');
    // A used code cannot be used again.
    expect((await fails(verifyBankLink(s.userId, { linkId: started.linkId, code: s.codeOf(s.sent[0]) }, s.deps))).status).toBe(404);
  });

  it('valida el formulario y el bolsillo', async () => {
    const s = setup();
    expect((await fails(startBankLink(s.userId, { ...s.form, last4: '12' }, s.deps))).code).toBe('VALIDATION_ERROR');
    expect((await fails(startBankLink(s.userId, { ...s.form, holder: '' }, s.deps))).code).toBe('VALIDATION_ERROR');
    expect((await fails(startBankLink(s.userId, { ...s.form, pocketId: s.cashPocket }, s.deps))).status).toBe(400);
    expect((await fails(startBankLink(s.userId, { ...s.form, pocketId: newId() }, s.deps))).status).toBe(404);
    expect((await fails(startBankLink(newId(), s.form, s.deps))).status).toBe(404);
  });

  it('5 intentos como máximo y el código vence a los 10 minutos', async () => {
    const s = setup();
    const { linkId } = await startBankLink(s.userId, s.form, s.deps);
    const wrong = s.codeOf(s.sent[0]) === '000000' ? '111111' : '000000';
    const first = await fails(verifyBankLink(s.userId, { linkId, code: wrong }, s.deps));
    expect(first).toMatchObject({ code: 'CODE_INVALID', message: 'Código incorrecto. Te quedan 4 intentos.' });
    for (let i = 0; i < 4; i++) await fails(verifyBankLink(s.userId, { linkId, code: wrong }, s.deps));
    expect((await fails(verifyBankLink(s.userId, { linkId, code: s.codeOf(s.sent[0]) }, s.deps))).code).toBe('RATE_LIMITED');

    const again = await startBankLink(s.userId, s.form, s.deps);
    s.tick(10 * 60 * 1000);
    expect((await fails(verifyBankLink(s.userId, { linkId: again.linkId, code: s.codeOf(s.sent[1]) }, s.deps))).code).toBe('CODE_EXPIRED');
  });

  it('otro usuario no puede usar el código', async () => {
    const s = setup();
    const { linkId } = await startBankLink(s.userId, s.form, s.deps);
    expect((await fails(verifyBankLink(newId(), { linkId, code: s.codeOf(s.sent[0]) }, s.deps))).status).toBe(404);
  });

  it('sin SMTP: en desarrollo muestra el código en la consola; en producción avisa', async () => {
    const logs: string[] = [];
    const dev = setup({ configured: false, devLog: (m) => logs.push(m) });
    const { linkId } = await startBankLink(dev.userId, dev.form, dev.deps);
    const code = /(\d{6})$/.exec(logs[0] ?? '')?.[1] ?? '';
    await expect(verifyBankLink(dev.userId, { linkId, code }, dev.deps)).resolves.toMatchObject({ account_mask: '•••• 1234' });

    const prod = setup({ configured: false });
    expect((await fails(startBankLink(prod.userId, prod.form, prod.deps))).code).toBe('EMAIL_UNAVAILABLE');
  });
});
