import { newId, type PushResult, type SyncChange, type SyncTable } from '@numis/shared';
import { beforeEach, describe, expect, it } from 'vitest';
import type { Db } from '@/db/database';
import { createTestDb } from '@/db/testing/node-sqlite';
import { categoriesRepo, pocketsRepo, transactionsRepo, type RepoContext } from '@/repos';
import { createSyncEngine, readCursor, syncSummary, type SyncTransport } from './engine';

type Row = Record<string, unknown>;

/** In-memory server with the same rules as sync_push / sync_pull (migration 20261216100000). */
function fakeServer() {
  const rows = new Map<string, { table: SyncTable; row: Row }>();
  let version = 0;
  let pushes = 0;
  const reject = new Set<string>();
  return {
    rows,
    get pushes() {
      return pushes;
    },
    /** Makes the server answer `invalid` for this id. */
    reject: (id: string) => reject.add(id),
    count: (table: SyncTable) => [...rows.values()].filter((r) => r.table === table).length,
    get: (id: string) => rows.get(id)?.row,
    transport(beforeAnswer?: () => void): SyncTransport {
      return {
        async push({ changes }) {
          pushes++;
          const results = changes.map(({ table, row }): PushResult => {
            const id = String(row.id);
            if (reject.has(id)) return { id, status: 'invalid', reason: 'amount: Too big' };
            const current = rows.get(id);
            if (!current || String(row.updated_at) > String(current.row.updated_at)) {
              version++;
              rows.set(id, { table, row: { ...row, server_version: version } });
              return { id, status: 'accepted', serverVersion: version };
            }
            return { id, status: 'conflict', serverRow: current.row };
          });
          beforeAnswer?.();
          return { results };
        },
        async pull(cursor, limit) {
          const newer = [...rows.values()]
            .filter((r) => Number(r.row.server_version) > cursor)
            .sort((a, b) => Number(a.row.server_version) - Number(b.row.server_version));
          const page = newer.slice(0, limit) as SyncChange[];
          return { changes: page, nextCursor: Number(page.at(-1)?.row.server_version ?? cursor), hasMore: newer.length > limit };
        },
      };
    },
  };
}

const userId = newId();
let server: ReturnType<typeof fakeServer>;
let clock: Date;
const later = (minutes = 1) => {
  clock = new Date(clock.getTime() + minutes * 60_000);
};

async function phone(transport?: SyncTransport) {
  const db: Db = await createTestDb();
  const ctx: RepoContext = { db, userId, now: () => clock };
  const engine = createSyncEngine({ db, transport: transport ?? server.transport(), deviceId: newId(), now: () => clock });
  return { db, ctx, engine };
}

function seed(ctx: RepoContext) {
  const pocket = pocketsRepo.create(ctx, { name: 'Efectivo', kind: 'cash', icon: 'Money', color: '#8A5A14' });
  const category = categoriesRepo.create(ctx, { name: 'Transporte', kind: 'expense', icon: 'Bus', color: '#9A4322' });
  return { pocket, category };
}
const spend = (ctx: RepoContext, ids: { pocket: { id: string }; category: { id: string } }, amount = 3_200) =>
  transactionsRepo.create(ctx, { type: 'expense', amount, pocket_id: ids.pocket.id, category_id: ids.category.id });

beforeEach(() => {
  server = fakeServer();
  clock = new Date('2026-12-15T15:00:00.000Z');
});

describe('sync engine (docs/06 › Casos de prueba obligatorios)', () => {
  it('caso 1: 3 movements made offline reach the server and nothing stays pending', async () => {
    const a = await phone();
    const ids = seed(a.ctx);
    for (const amount of [3_200, 2_000, 12_500]) spend(a.ctx, ids, amount);
    expect(syncSummary(a.db).pending).toBe(5);
    const report = await a.engine.sync();
    expect(report.pushed).toBe(5);
    expect(server.count('transactions')).toBe(3);
    expect(syncSummary(a.db)).toMatchObject({ pending: 0, errors: [], lastSyncAt: clock.toISOString() });
    expect(transactionsRepo.list(a.ctx)[0]).toMatchObject({ sync_status: 'synced', server_version: expect.any(Number) });
  });

  it('caso 2: a push whose answer got lost is sent again without duplicates', async () => {
    let failOnce = true;
    const base = server.transport();
    const flaky: SyncTransport = {
      pull: base.pull,
      async push(body) {
        const answer = await base.push(body);
        if (failOnce) {
          failOnce = false;
          throw new TypeError('Network request failed');
        }
        return answer;
      },
    };
    const a = await phone(flaky);
    spend(a.ctx, seed(a.ctx));
    await expect(a.engine.sync()).rejects.toThrow('Network request failed');
    expect(syncSummary(a.db).pending).toBe(3);
    await a.engine.sync();
    expect(server.count('transactions')).toBe(1);
    expect(syncSummary(a.db).pending).toBe(0);
  });

  it('HU-21: a movement made on phone A shows up on phone B', async () => {
    const a = await phone();
    const b = await phone();
    spend(a.ctx, seed(a.ctx));
    await a.engine.sync();
    await b.engine.sync();
    expect(transactionsRepo.list(b.ctx).map((t) => t.amount)).toEqual([3_200]);
    expect(transactionsRepo.balances(b.ctx).total).toBe(-3_200);
    expect(syncSummary(b.db).pending).toBe(0);
  });

  it('caso 3 / HU-21: the same movement edited on A (10:00) and B (10:05) ends as B on both', async () => {
    const a = await phone();
    const b = await phone();
    const tx = spend(a.ctx, seed(a.ctx));
    await a.engine.sync();
    await b.engine.sync();
    later();
    transactionsRepo.update(a.ctx, tx.id, { note: 'A 10:00' });
    later(5);
    transactionsRepo.update(b.ctx, tx.id, { note: 'B 10:05' });
    await b.engine.sync();
    await a.engine.sync(); // A's edit is older: the server answers conflict and A takes B's
    await b.engine.sync();
    expect(transactionsRepo.get(a.ctx, tx.id)).toMatchObject({ note: 'B 10:05', sync_status: 'synced' });
    expect(transactionsRepo.get(b.ctx, tx.id)?.note).toBe('B 10:05');
    expect(server.get(tx.id)?.note).toBe('B 10:05');
  });

  it('caso 4: an edit made while its push is travelling stays pending and goes next time', async () => {
    let ctx: RepoContext | undefined;
    let txId = '';
    const a = await phone(
      server.transport(() => {
        if (ctx && txId) {
          later();
          transactionsRepo.update(ctx, txId, { amount: 9_999 });
          txId = '';
        }
      }),
    );
    ctx = a.ctx;
    txId = spend(a.ctx, seed(a.ctx)).id;
    const id = txId;
    await a.engine.sync();
    expect(transactionsRepo.get(a.ctx, id)?.sync_status).toBe('pending');
    expect(server.get(id)?.amount).toBe(3_200);
    await a.engine.sync();
    expect(server.get(id)?.amount).toBe(9_999);
    expect(transactionsRepo.get(a.ctx, id)?.sync_status).toBe('synced');
  });

  it('caso 5: deleting on A after an edit on B: the delete wins on both', async () => {
    const a = await phone();
    const b = await phone();
    const tx = spend(a.ctx, seed(a.ctx));
    await a.engine.sync();
    await b.engine.sync();
    later();
    transactionsRepo.update(b.ctx, tx.id, { note: 'editado en B' });
    later();
    transactionsRepo.remove(a.ctx, tx.id);
    await a.engine.sync();
    await b.engine.sync();
    expect(transactionsRepo.get(b.ctx, tx.id)).toBeUndefined();
    expect(server.get(tx.id)?.deleted_at).not.toBeNull();
  });

  it('a pulled row never overwrites a newer local edit that is still pending', async () => {
    const a = await phone();
    const b = await phone();
    const tx = spend(a.ctx, seed(a.ctx));
    await a.engine.sync();
    await b.engine.sync();
    later();
    transactionsRepo.update(a.ctx, tx.id, { note: 'servidor' });
    await a.engine.sync();
    later();
    transactionsRepo.update(b.ctx, tx.id, { note: 'local más nueva' });
    // The cycle pushes before it pulls, so B's newer edit also wins on the server.
    await b.engine.sync();
    expect(transactionsRepo.get(b.ctx, tx.id)?.note).toBe('local más nueva');
    expect(server.get(tx.id)?.note).toBe('local más nueva');
  });

  it('a rejected row is marked error with its reason and the rest sync', async () => {
    const a = await phone();
    const ids = seed(a.ctx);
    const bad = spend(a.ctx, ids);
    spend(a.ctx, ids, 1_000);
    server.reject(bad.id);
    const report = await a.engine.sync();
    expect(report.rejected).toBe(1);
    expect(transactionsRepo.get(a.ctx, bad.id)?.sync_status).toBe('error');
    expect(syncSummary(a.db)).toMatchObject({ pending: 0, errors: [{ row_id: bad.id, table_name: 'transactions', reason: 'amount: Too big' }] });
  });

  it('caso 8: pulls 2.000 rows in pages and keeps the cursor', async () => {
    const a = await phone();
    const ids = seed(a.ctx);
    for (let i = 0; i < 2_000; i++) spend(a.ctx, ids, 1_000 + i);
    await a.engine.sync();
    expect(server.pushes).toBe(11); // 2.002 rows in batches of 200
    const b = await phone();
    const report = await b.engine.sync();
    expect(report.pulled).toBe(2_002);
    expect(readCursor(b.db)).toBe(2_002);
    expect(transactionsRepo.list(b.ctx, { limit: 5_000 })).toHaveLength(2_000);
  }, 30_000); // 2.000 rows: slower on the CI machines

  it('runs one cycle at a time: a second call waits for the first', async () => {
    const a = await phone();
    spend(a.ctx, seed(a.ctx));
    const [first, second] = await Promise.all([a.engine.sync(), a.engine.sync()]);
    expect(first).toBe(second);
    expect(server.pushes).toBe(1);
  });
});
