import {
  MAX_PULL_LIMIT,
  MAX_PUSH_CHANGES,
  SYNC_TABLES,
  type PullResponse,
  type PushRequest,
  type PushResult,
  type SyncChange,
  type SyncTable,
} from '@numis/shared';
import { count, eq, getTableColumns, sql, type SQL } from 'drizzle-orm';
import type { Db } from '@/db/database';
import { syncErrors, syncState, syncedTables } from '@/db/schema';
import { nowIsoUtc } from '@/lib/clock';

/** How the engine talks to the API (the real one adds the token; tests use a fake server). */
export interface SyncTransport {
  push(body: PushRequest): Promise<{ results: PushResult[] }>;
  pull(cursor: number, limit: number): Promise<PullResponse>;
}

export interface SyncReport {
  pushed: number;
  pulled: number;
  rejected: number;
}

type Row = Record<string, unknown>;
/** Columns that only exist on the phone: they never travel to the server. */
const LOCAL_ONLY = new Set(['sync_status', 'local_version']);
const SYNC_STATE_ID = 1;

const tableOf = (name: SyncTable) => syncedTables[name];

function pendingRows(db: Db, name: SyncTable): Row[] {
  const table = tableOf(name);
  return db.select().from(table).where(eq(table.sync_status, 'pending')).all() as Row[];
}

function localMeta(db: Db, name: SyncTable, id: string) {
  const table = tableOf(name);
  return db
    .select({ updated_at: table.updated_at, sync_status: table.sync_status, local_version: table.local_version })
    .from(table)
    .where(eq(table.id, id))
    .get();
}

/** The row as the server knows it (no phone-only columns). */
function toWire(row: Row): Row {
  return Object.fromEntries(Object.entries(row).filter(([key]) => !LOCAL_ONLY.has(key)));
}

/** Writes a server row into the local table as `synced`, keeping only the columns this table has. */
function writeSynced(db: Db, name: SyncTable, remote: Row, localVersion: number): void {
  const table = tableOf(name);
  const columns = Object.values(getTableColumns(table));
  const values: Row = { ...remote, sync_status: 'synced', local_version: localVersion };
  const present = columns.filter((c) => c.name in values);
  const names = sql.join(
    present.map((c) => sql.identifier(c.name)),
    sql`, `,
  );
  const params = sql.join(
    present.map((c) => {
      const value = values[c.name];
      return sql`${value === null || value === undefined ? null : c.mapToDriverValue(value)}`;
    }),
    sql`, `,
  );
  const updates = sql.join(
    present.filter((c) => c.name !== 'id').map((c) => sql`${sql.identifier(c.name)} = excluded.${sql.identifier(c.name)}`),
    sql`, `,
  );
  db.run(sql`insert into ${table} (${names}) values (${params}) on conflict (id) do update set ${updates}`);
}

/**
 * Applies a row that came from the server (docs/06 › Regla del pull): a local pending
 * edit that is newer than it stays, to be pushed next; otherwise the server row wins.
 */
export function applyRemote(db: Db, name: SyncTable, remote: Row): 'applied' | 'kept-local' {
  const id = String(remote.id);
  const local = localMeta(db, name, id);
  if (local && local.sync_status !== 'synced' && local.updated_at > String(remote.updated_at)) return 'kept-local';
  writeSynced(db, name, remote, local?.local_version ?? 0);
  db.delete(syncErrors).where(eq(syncErrors.row_id, id)).run();
  return 'applied';
}

function run(db: Db, query: SQL) {
  db.run(query);
}

/** Confirms an accepted row only if nobody edited it while the push was travelling (docs/06). */
function confirm(db: Db, name: SyncTable, id: string, sentVersion: number, serverVersion: number) {
  const table = tableOf(name);
  run(
    db,
    sql`update ${table} set sync_status = 'synced', server_version = ${serverVersion}
        where id = ${id} and local_version = ${sentVersion}`,
  );
  db.delete(syncErrors).where(eq(syncErrors.row_id, id)).run();
}

function reject(db: Db, name: SyncTable, id: string, sentVersion: number, reason: string, at: string) {
  const table = tableOf(name);
  run(db, sql`update ${table} set sync_status = 'error' where id = ${id} and local_version = ${sentVersion}`);
  db.insert(syncErrors)
    .values({ row_id: id, table_name: name, reason, at })
    .onConflictDoUpdate({ target: syncErrors.row_id, set: { table_name: name, reason, at } })
    .run();
}

export function readCursor(db: Db): number {
  return db.select().from(syncState).where(eq(syncState.id, SYNC_STATE_ID)).get()?.last_pull_cursor ?? 0;
}

function saveState(db: Db, values: { last_pull_cursor?: number; last_sync_at?: string; last_error?: string | null }) {
  db.insert(syncState)
    .values({ id: SYNC_STATE_ID, ...values })
    .onConflictDoUpdate({ target: syncState.id, set: values })
    .run();
}

/** What Ajustes › Sincronización shows (HU-22, RF-SYNC-05). */
export function syncSummary(db: Db) {
  let pending = 0;
  for (const name of SYNC_TABLES) {
    const table = tableOf(name);
    pending += db.select({ n: count() }).from(table).where(eq(table.sync_status, 'pending')).get()?.n ?? 0;
  }
  const state = db.select().from(syncState).where(eq(syncState.id, SYNC_STATE_ID)).get();
  return {
    pending,
    errors: db.select().from(syncErrors).all(),
    lastSyncAt: state?.last_sync_at ?? null,
  };
}

/**
 * The sync cycle (docs/06): first push what is pending, in batches of 200 and in table
 * order, then pull until there is nothing more. Only one cycle runs at a time.
 */
export function createSyncEngine({ db, transport, deviceId, now = () => new Date() }: { db: Db; transport: SyncTransport; deviceId: string; now?: () => Date }) {
  let running: Promise<SyncReport> | null = null;

  async function pushAll(report: SyncReport) {
    const queue: { table: SyncTable; row: Row }[] = SYNC_TABLES.flatMap((table) => pendingRows(db, table).map((row) => ({ table, row })));
    for (let i = 0; i < queue.length; i += MAX_PUSH_CHANGES) {
      const batch = queue.slice(i, i + MAX_PUSH_CHANGES);
      const changes = batch.map(({ table, row }) => ({ table, row: toWire(row) }) as SyncChange);
      const { results } = await transport.push({ deviceId, changes });
      const at = nowIsoUtc(now());
      db.transaction(() => {
        batch.forEach(({ table, row }) => {
          const id = String(row.id);
          const sent = Number(row.local_version);
          const result = results.find((r) => r.id === id);
          if (!result) return; // stays pending and goes again next time
          if (result.status === 'accepted') {
            confirm(db, table, id, sent, result.serverVersion);
            report.pushed++;
          } else if (result.status === 'conflict') {
            applyRemote(db, table, result.serverRow);
          } else {
            reject(db, table, id, sent, result.reason, at);
            report.rejected++;
          }
        });
      });
    }
  }

  async function pullAll(report: SyncReport) {
    let cursor = readCursor(db);
    for (;;) {
      const page = await transport.pull(cursor, MAX_PULL_LIMIT);
      db.transaction(() => {
        for (const change of page.changes) {
          applyRemote(db, change.table, change.row);
          report.pulled++;
        }
        saveState(db, { last_pull_cursor: page.nextCursor });
      });
      if (!page.hasMore || page.nextCursor === cursor) break;
      cursor = page.nextCursor;
    }
  }

  return {
    /** Runs one cycle; if one is already running, waits for that one instead (mutex). */
    sync(): Promise<SyncReport> {
      running ??= (async () => {
        const report: SyncReport = { pushed: 0, pulled: 0, rejected: 0 };
        try {
          await pushAll(report);
          await pullAll(report);
          saveState(db, { last_sync_at: nowIsoUtc(now()), last_error: null });
          return report;
        } finally {
          running = null;
        }
      })();
      return running;
    },
  };
}

export type SyncEngine = ReturnType<typeof createSyncEngine>;

/**
 * Erases this account's data from the phone after signing out (docs/06 › Cierre de sesión).
 * The only place that hard-deletes synced tables: the rows still live on the server.
 */
export function wipeLocalData(db: Db): void {
  db.transaction(() => {
    for (const name of SYNC_TABLES) db.delete(tableOf(name)).run();
    db.delete(syncErrors).run();
    db.delete(syncState).run();
  });
}
