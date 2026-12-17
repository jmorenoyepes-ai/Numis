import { newId } from '@numis/shared';
import { sql } from 'drizzle-orm';
import { ZodError } from 'zod';
import { beforeEach, describe, expect, it } from 'vitest';
import type { Db } from '@/db/database';
import { createTestDb } from '@/db/testing/node-sqlite';
import { categoriesRepo, pocketsRepo, RepoError, transactionsRepo, type RepoContext } from '.';

let db: Db;
let ctx: RepoContext;
let clock: Date;
const tick = (ms = 1000) => {
  clock = new Date(clock.getTime() + ms);
};

beforeEach(async () => {
  db = await createTestDb();
  clock = new Date('2026-12-15T15:00:00.000Z');
  ctx = { db, userId: newId(), now: () => clock };
});

const nequi = () => pocketsRepo.create(ctx, { name: 'Nequi', kind: 'digital_wallet', icon: 'wallet', color: '#B5562F' });
const transporte = () => categoriesRepo.create(ctx, { name: 'Transporte', kind: 'expense', icon: 'bus', color: '#5B6B3A' });

async function expectRepoError(fn: () => unknown, code: string) {
  let error: unknown;
  try {
    fn();
  } catch (e) {
    error = e;
  }
  expect(error).toBeInstanceOf(RepoError);
  expect(error).toMatchObject({ code });
}

describe('every write marks the row for sync (docs/06 › Escribir localmente)', () => {
  it('creates rows as pending, version 1, with a client UUID v7', () => {
    const p = nequi();
    expect(p).toMatchObject({ sync_status: 'pending', local_version: 1, server_version: null, deleted_at: null });
    expect(p.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7/);
    expect(p.created_at).toBe('2026-12-15T15:00:00.000Z');
  });

  it('edits bump local_version and updated_at and go back to pending', () => {
    const p = nequi();
    db.run(sql`update pockets set sync_status = 'synced'`);
    tick();
    const edited = pocketsRepo.update(ctx, p.id, { name: 'Nequi Caro' });
    expect(edited).toMatchObject({ name: 'Nequi Caro', sync_status: 'pending', local_version: 2 });
    expect(edited.updated_at).toBe('2026-12-15T15:00:01.000Z');
    expect(edited.created_at).toBe(p.created_at);
  });

  it('never deletes rows: removing sets deleted_at and hides them', () => {
    const p = nequi();
    pocketsRepo.remove(ctx, p.id);
    expect(pocketsRepo.list(ctx)).toHaveLength(0);
    const raw = db.all<{ deleted_at: string; sync_status: string }>(sql`select deleted_at, sync_status from pockets`);
    expect(raw).toEqual([{ deleted_at: '2026-12-15T15:00:00.000Z', sync_status: 'pending' }]);
  });

  it('a pocket with balance, movements or recurring rules is archived, not deleted (RF-POCKET-08)', () => {
    const p = nequi();
    const bus = transporte();
    transactionsRepo.create(ctx, { type: 'expense', amount: 3_200, pocket_id: p.id, category_id: bus.id });
    expect(pocketsRepo.inUse(ctx, p.id)).toBe(true);
    expect(() => pocketsRepo.remove(ctx, p.id)).toThrow('Archívalo para guardar tu historia');
    const conSaldo = pocketsRepo.create(ctx, { name: 'Alcancía', kind: 'cash', icon: 'Money', color: '#B5562F', initial_balance: 5_000 });
    expect(pocketsRepo.inUse(ctx, conSaldo.id)).toBe(true);
    const vacio = pocketsRepo.create(ctx, { name: 'Daviplata', kind: 'digital_wallet', icon: 'Wallet', color: '#B5562F' });
    expect(pocketsRepo.inUse(ctx, vacio.id)).toBe(false);
    pocketsRepo.remove(ctx, vacio.id);
    expect(pocketsRepo.get(ctx, vacio.id)).toBeUndefined();
  });

  it('only sees the signed-in user rows', () => {
    nequi();
    const other = { ...ctx, userId: newId() };
    expect(pocketsRepo.list(other)).toHaveLength(0);
  });
});

describe('pockets (HU-05)', () => {
  it('warns about repeated names ignoring case and spaces', async () => {
    nequi();
    expect(pocketsRepo.nameTaken(ctx, ' nequi ')).toBe(true);
    await expectRepoError(
      () => pocketsRepo.create(ctx, { name: 'NEQUI', kind: 'bank', icon: 'bank', color: '#000000' }),
      'DUPLICATE_NAME',
    );
  });

  it('keeps the order in which they were created and hides archived ones', () => {
    const a = nequi();
    const b = pocketsRepo.create(ctx, { name: 'Efectivo', kind: 'cash', icon: 'cash', color: '#5B6B3A' });
    expect(b.sort_order).toBe(1);
    pocketsRepo.archive(ctx, a.id);
    expect(pocketsRepo.list(ctx).map((p) => p.name)).toEqual(['Efectivo']);
    expect(pocketsRepo.list(ctx, { includeArchived: true })).toHaveLength(2);
  });

  it('validates with the shared schemas', () => {
    expect(() => pocketsRepo.create(ctx, { name: '', kind: 'cash', icon: 'x', color: '#000000' })).toThrow(ZodError);
    expect(() => pocketsRepo.create(ctx, { name: 'X', kind: 'cash', icon: 'x', color: 'rojo' })).toThrow(ZodError);
  });
});

describe('categories (HU-06)', () => {
  it('allows the same name in income and expense, not twice in the same kind', async () => {
    transporte();
    expect(() => categoriesRepo.create(ctx, { name: 'Transporte', kind: 'income', icon: 'bus', color: '#5B6B3A' })).not.toThrow();
    await expectRepoError(() => transporte(), 'DUPLICATE_NAME');
    expect(categoriesRepo.list(ctx, { kind: 'expense' })).toHaveLength(1);
  });
});

describe('transactions (HU-07, HU-08)', () => {
  it('records an expense with sensible defaults', () => {
    const p = nequi();
    const c = transporte();
    const t = transactionsRepo.create(ctx, { type: 'expense', amount: 3_200, pocket_id: p.id, category_id: c.id });
    expect(t).toMatchObject({ source: 'manual', note: null, occurred_at: '2026-12-15T15:00:00.000Z', sync_status: 'pending' });
  });

  it('rejects references that do not exist or do not fit the type', async () => {
    const p = nequi();
    const c = transporte();
    const sueldo = categoriesRepo.create(ctx, { name: 'Sueldo', kind: 'income', icon: 'cash', color: '#5B6B3A' });
    await expectRepoError(
      () => transactionsRepo.create(ctx, { type: 'expense', amount: 1, pocket_id: newId(), category_id: c.id }),
      'INVALID_REFERENCE',
    );
    await expectRepoError(
      () => transactionsRepo.create(ctx, { type: 'expense', amount: 1, pocket_id: p.id, category_id: sueldo.id }),
      'INVALID_REFERENCE',
    );
    await expectRepoError(
      () => transactionsRepo.create(ctx, { type: 'goal_deposit', amount: 1, pocket_id: p.id, goal_id: newId() }),
      'INVALID_REFERENCE',
    );
  });

  it('enforces the shape of each type and positive integer amounts', () => {
    const p = nequi();
    const c = transporte();
    expect(() => transactionsRepo.create(ctx, { type: 'expense', amount: 3_200, pocket_id: p.id })).toThrow(ZodError);
    expect(() => transactionsRepo.create(ctx, { type: 'expense', amount: 0, pocket_id: p.id, category_id: c.id })).toThrow(ZodError);
    expect(() => transactionsRepo.create(ctx, { type: 'expense', amount: 3.5, pocket_id: p.id, category_id: c.id })).toThrow(ZodError);
    expect(() => transactionsRepo.create(ctx, { type: 'transfer', amount: 1, pocket_id: p.id, to_pocket_id: p.id })).toThrow(ZodError);
  });

  it('lists newest first and supports undo after delete', () => {
    const p = nequi();
    const c = transporte();
    const first = transactionsRepo.create(ctx, { type: 'expense', amount: 1_000, pocket_id: p.id, category_id: c.id });
    tick();
    const second = transactionsRepo.create(ctx, { type: 'expense', amount: 2_000, pocket_id: p.id, category_id: c.id, occurred_at: clock.toISOString() });
    expect(transactionsRepo.list(ctx).map((t) => t.id)).toEqual([second.id, first.id]);

    transactionsRepo.remove(ctx, second.id);
    expect(transactionsRepo.list(ctx).map((t) => t.id)).toEqual([first.id]);
    const restored = transactionsRepo.restore(ctx, second.id);
    expect(restored).toMatchObject({ deleted_at: null, local_version: 3, sync_status: 'pending' });
  });

  it('editing revalidates the whole movement', () => {
    const p = nequi();
    const c = transporte();
    const t = transactionsRepo.create(ctx, { type: 'expense', amount: 1_000, pocket_id: p.id, category_id: c.id });
    expect(transactionsRepo.update(ctx, t.id, { amount: 1_500 }).amount).toBe(1_500);
    expect(() => transactionsRepo.update(ctx, t.id, { type: 'transfer' })).toThrow(ZodError);
  });

  it('exports every movement of the range with names, oldest first and without deleted ones (RF-AUTH-10)', () => {
    const p = nequi();
    const efectivo = pocketsRepo.create(ctx, { name: 'Efectivo', kind: 'cash', icon: 'money', color: '#B5562F' });
    const c = transporte();
    const bus = transactionsRepo.create(ctx, { type: 'expense', amount: 3_200, pocket_id: p.id, category_id: c.id, note: 'Bus' });
    tick();
    transactionsRepo.transfer(ctx, { fromPocketId: p.id, toPocketId: efectivo.id, amount: 50_000 });
    tick();
    const borrado = transactionsRepo.create(ctx, { type: 'expense', amount: 1, pocket_id: p.id, category_id: c.id });
    transactionsRepo.remove(ctx, borrado.id);
    for (let i = 0; i < 60; i++) {
      transactionsRepo.create(ctx, { type: 'expense', amount: 100, pocket_id: p.id, category_id: c.id, occurred_at: '2026-11-01T12:00:00.000Z' });
    }

    const rows = transactionsRepo.forExport(ctx, { from: '2026-12-01T05:00:00.000Z', to: '2027-01-01T05:00:00.000Z' });
    expect(rows).toEqual([
      { type: 'expense', amount: 3_200, occurred_at: bus.occurred_at, note: 'Bus', category: 'Transporte', pocket: 'Nequi', to_pocket: null, goal: null },
      expect.objectContaining({ type: 'transfer', amount: 50_000, pocket: 'Nequi', to_pocket: 'Efectivo', category: null }),
    ]);
    // Not paged like the list: all 62 without a range.
    expect(transactionsRepo.forExport(ctx)).toHaveLength(62);
  });
});

describe('balances (docs/05, computed and never stored)', () => {
  it('adds up the initial balance and the movements, and ignores deleted ones', () => {
    const p = pocketsRepo.create(ctx, { name: 'Nequi', kind: 'digital_wallet', icon: 'w', color: '#B5562F', initial_balance: 100_000 });
    const efectivo = pocketsRepo.create(ctx, { name: 'Efectivo', kind: 'cash', icon: 'c', color: '#5B6B3A' });
    const c = transporte();
    transactionsRepo.create(ctx, { type: 'expense', amount: 3_200, pocket_id: p.id, category_id: c.id });
    transactionsRepo.create(ctx, { type: 'transfer', amount: 20_000, pocket_id: p.id, to_pocket_id: efectivo.id });
    const gone = transactionsRepo.create(ctx, { type: 'expense', amount: 50_000, pocket_id: p.id, category_id: c.id });
    transactionsRepo.remove(ctx, gone.id);

    const { byPocket, total } = transactionsRepo.balances(ctx);
    expect(byPocket.get(p.id)).toBe(76_800);
    expect(byPocket.get(efectivo.id)).toBe(20_000);
    expect(total).toBe(96_800);
  });
});
