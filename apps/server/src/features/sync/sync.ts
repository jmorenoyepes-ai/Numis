import {
  pullQuerySchema,
  pushRequestSchema,
  SYNC_TABLES,
  syncRowSchemas,
  type PullResponse,
  type PushResult,
  type SyncChange,
} from '@numis/shared';

/**
 * What the sync endpoints need from the database. The real one calls the SQL functions
 * `sync_push` / `sync_pull` (migration 20261216100000), where "newest wins" is decided
 * atomically per row; tests use a fake.
 */
export interface SyncBackend {
  push(userId: string, changes: SyncChange[]): Promise<PushResult[]>;
  /** Rows of the user with server_version > cursor, ascending, at most `limit`. */
  pull(userId: string, cursor: number, limit: number): Promise<SyncChange[]>;
}

/**
 * Postgres returns timestamps as "2026-12-15T17:30:00.123+00:00". The phone compares
 * `updated_at` as text, so every `*_at` travels as ISO UTC with milliseconds ("…Z").
 */
export function normalizeRow(row: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(row)) {
    out[key] = key.endsWith('_at') && typeof value === 'string' ? new Date(value).toISOString() : value;
  }
  return out;
}

const firstIssue = (issues: { path: PropertyKey[]; message: string }[]) => {
  const issue = issues[0];
  if (!issue) return 'Datos inválidos';
  return issue.path.length ? `${issue.path.map(String).join('.')}: ${issue.message}` : issue.message;
};

/** POST /sync/push (docs/06 › Regla del push). One result per change, in the same order. */
export async function push(userId: string, body: unknown, backend: SyncBackend): Promise<{ results: PushResult[] }> {
  const { changes } = pushRequestSchema.parse(body);
  const results: (PushResult | undefined)[] = new Array(changes.length);
  const valid: { index: number; change: SyncChange }[] = [];

  changes.forEach(({ table, row }, index) => {
    const owner = table === 'profiles' ? row.id : row.user_id;
    if (owner !== userId) {
      results[index] = { id: row.id, status: 'invalid', reason: 'No puedes escribir datos de otro usuario' };
      return;
    }
    const parsed = syncRowSchemas[table].safeParse(row);
    if (!parsed.success) {
      results[index] = { id: row.id, status: 'invalid', reason: firstIssue(parsed.error.issues) };
      return;
    }
    valid.push({ index, change: { table, row: parsed.data as SyncChange['row'] } });
  });

  // Parents before children (docs/06 › Orden de las tablas), whatever order the phone used.
  valid.sort((a, b) => SYNC_TABLES.indexOf(a.change.table) - SYNC_TABLES.indexOf(b.change.table) || a.index - b.index);
  if (valid.length > 0) {
    const fromDb = await backend.push(userId, valid.map((v) => v.change));
    valid.forEach(({ index }, i) => {
      const result = fromDb[i];
      if (!result) throw new Error('sync_push devolvió menos resultados que cambios');
      results[index] = result.status === 'conflict' ? { ...result, serverRow: normalizeRow(result.serverRow) } : result;
    });
  }
  return { results: results.filter((r): r is PushResult => r !== undefined) };
}

/** GET /sync/pull?cursor=N&limit=500 (docs/06 › Ciclo). */
export async function pull(userId: string, query: Record<string, string | null>, backend: SyncBackend): Promise<PullResponse> {
  const { cursor, limit } = pullQuerySchema.parse({ cursor: query.cursor ?? undefined, limit: query.limit ?? undefined });
  const rows = await backend.pull(userId, cursor, limit + 1);
  const page = rows.slice(0, limit);
  const last = page.at(-1)?.row.server_version;
  return {
    changes: page.map((c) => ({ table: c.table, row: normalizeRow(c.row) as SyncChange['row'] })),
    nextCursor: typeof last === 'number' ? last : cursor,
    hasMore: rows.length > limit,
  };
}
