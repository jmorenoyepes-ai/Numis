import { newId, type PushResult, type SyncChange } from '@numis/shared';
import { describe, expect, it } from 'vitest';
import { ZodError } from 'zod';
import { normalizeRow, pull, push, type SyncBackend } from './sync';

const userId = newId();
const now = '2026-12-15T17:30:00.000Z';
const pocket = (over: Record<string, unknown> = {}) => ({
  id: newId(),
  user_id: userId,
  name: 'Efectivo',
  kind: 'cash',
  icon: 'Money',
  color: '#B5562F',
  initial_balance: 0,
  include_in_total: true,
  sort_order: 0,
  archived_at: null,
  created_at: now,
  updated_at: now,
  deleted_at: null,
  ...over,
});
const category = () => ({ id: newId(), user_id: userId, name: 'Comida', kind: 'expense', icon: 'ForkKnife', color: '#9A4322', sort_order: 0, archived_at: null, created_at: now, updated_at: now, deleted_at: null });

/** Accepts everything and remembers what reached the database. */
function fakeBackend(rows: SyncChange[] = []) {
  const received: SyncChange[] = [];
  const backend: SyncBackend = {
    async push(_user, changes) {
      received.push(...changes);
      return changes.map((c, i): PushResult => ({ id: c.row.id, status: 'accepted', serverVersion: i + 1 }));
    },
    async pull(_user, cursor, limit) {
      return rows.filter((r) => Number(r.row.server_version) > cursor).slice(0, limit);
    },
  };
  return { backend, received };
}

describe('push (docs/06 › Regla del push)', () => {
  it('validates each row: a bad one is invalid with its reason, the rest still go', async () => {
    const { backend, received } = fakeBackend();
    const good = pocket();
    const bad = pocket({ amount: undefined, initial_balance: -5 });
    const { results } = await push(userId, { deviceId: newId(), changes: [{ table: 'pockets', row: bad }, { table: 'pockets', row: good }] }, backend);
    expect(results.map((r) => r.status)).toEqual(['invalid', 'accepted']);
    expect(results[0]).toMatchObject({ id: bad.id, reason: expect.stringContaining('initial_balance') });
    expect(received.map((c) => c.row.id)).toEqual([good.id]);
  });

  it('never writes rows of another user (CLAUDE.md, regla 8)', async () => {
    const { backend, received } = fakeBackend();
    const { results } = await push(userId, { deviceId: newId(), changes: [{ table: 'pockets', row: pocket({ user_id: newId() }) }] }, backend);
    expect(results[0]).toMatchObject({ status: 'invalid', reason: 'No puedes escribir datos de otro usuario' });
    expect(received).toHaveLength(0);
  });

  it('drops phone-only columns and sends parents first, answering in the original order', async () => {
    const { backend, received } = fakeBackend();
    const p = pocket({ sync_status: 'pending', local_version: 3 });
    const c = category();
    const { results } = await push(userId, { deviceId: newId(), changes: [{ table: 'categories', row: c }, { table: 'pockets', row: p }] }, backend);
    expect(received.map((r) => r.table)).toEqual(['pockets', 'categories']);
    expect(received[0]?.row).not.toHaveProperty('sync_status');
    expect(received[0]?.row).not.toHaveProperty('local_version');
    expect(results.map((r) => r.id)).toEqual([c.id, p.id]);
  });

  it('rejects more than 200 changes in one request', async () => {
    const { backend } = fakeBackend();
    const changes = Array.from({ length: 201 }, () => ({ table: 'pockets', row: pocket() }));
    await expect(push(userId, { deviceId: newId(), changes }, backend)).rejects.toBeInstanceOf(ZodError);
  });

  it('normalizes the timestamps of a conflicting server row', async () => {
    const p = pocket();
    const backend: SyncBackend = {
      push: async () => [{ id: p.id, status: 'conflict', serverRow: { ...p, updated_at: '2026-12-15T17:35:00.12+00:00' } }],
      pull: async () => [],
    };
    const { results } = await push(userId, { deviceId: newId(), changes: [{ table: 'pockets', row: p }] }, backend);
    expect(results[0]).toMatchObject({ status: 'conflict', serverRow: { updated_at: '2026-12-15T17:35:00.120Z' } });
  });
});

describe('pull', () => {
  const rows = (n: number): SyncChange[] =>
    Array.from({ length: n }, (_, i) => ({ table: 'pockets', row: { ...pocket(), server_version: i + 1 } }));

  it('pages with nextCursor and hasMore', async () => {
    const { backend } = fakeBackend(rows(5));
    const first = await pull(userId, { cursor: '0', limit: '2' }, backend);
    expect(first).toMatchObject({ nextCursor: 2, hasMore: true });
    const last = await pull(userId, { cursor: '4', limit: '2' }, backend);
    expect(last).toMatchObject({ nextCursor: 5, hasMore: false });
    expect(last.changes).toHaveLength(1);
  });

  it('keeps the cursor when there is nothing new, and defaults to 500', async () => {
    const { backend } = fakeBackend([]);
    expect(await pull(userId, { cursor: '42', limit: null }, backend)).toEqual({ changes: [], nextCursor: 42, hasMore: false });
  });

  it('rejects a limit above 500', async () => {
    const { backend } = fakeBackend();
    await expect(pull(userId, { cursor: '0', limit: '501' }, backend)).rejects.toBeInstanceOf(ZodError);
  });
});

describe('normalizeRow', () => {
  it('turns every *_at into ISO UTC with milliseconds and leaves the rest', () => {
    expect(normalizeRow({ updated_at: '2026-12-15T12:30:00-05:00', deleted_at: null, deadline: '2026-12-31', amount: 5 })).toEqual({
      updated_at: '2026-12-15T17:30:00.000Z',
      deleted_at: null,
      deadline: '2026-12-31',
      amount: 5,
    });
  });
});
