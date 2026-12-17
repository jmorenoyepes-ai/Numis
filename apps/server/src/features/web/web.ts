import {
  type Category,
  type Goal,
  type Pocket,
  type Profile,
  type PushResult,
  type Transaction,
} from '@numis/shared';
import { z } from 'zod';
import { ApiHttpError } from '@/lib/http';
import { push, type SyncBackend } from '@/features/sync/sync';

/**
 * Web panel (Fase 7, HU-70..HU-73). The web reads and writes through the same sync
 * functions as the phone, so what is edited here reaches the app by the pull and the
 * "newest wins" rule decides conflicts (docs/07 › Para la web).
 */

/** Everything the panel shows. Deleted rows are left out; reports are computed in the browser with `shared/calc`. */
export interface WebData {
  profile: Profile | null;
  pockets: Pocket[];
  categories: Category[];
  goals: Goal[];
  transactions: Transaction[];
}

const PAGE = 1000;

/** GET /web/data: reads every row of the user with the pull, page by page. */
export async function webData(userId: string, backend: SyncBackend): Promise<WebData> {
  const data: WebData = { profile: null, pockets: [], categories: [], goals: [], transactions: [] };
  let cursor = 0;
  for (;;) {
    const rows = await backend.pull(userId, cursor, PAGE);
    for (const { table, row } of rows) {
      if ('deleted_at' in row && row.deleted_at) continue;
      if (table === 'profiles') data.profile = row as Profile;
      else if (table === 'pockets') data.pockets.push(row as Pocket);
      else if (table === 'categories') data.categories.push(row as Category);
      else if (table === 'goals') data.goals.push(row as Goal);
      else if (table === 'transactions') data.transactions.push(row as Transaction);
    }
    const last = rows.at(-1)?.row.server_version;
    if (rows.length < PAGE || typeof last !== 'number') break;
    cursor = last;
  }
  data.pockets.sort((a, b) => a.sort_order - b.sort_order);
  data.categories.sort((a, b) => a.sort_order - b.sort_order);
  data.transactions.sort((a, b) => b.occurred_at.localeCompare(a.occurred_at));
  return data;
}

/** Tables the web may write (HU-72 and new movements). Budgets, recurring and favorites stay on the phone for now. */
export const WEB_TABLES = ['pockets', 'categories', 'goals', 'transactions'] as const;

const webChangesSchema = z.object({
  changes: z
    .array(
      z.object({
        table: z.enum(WEB_TABLES),
        row: z.record(z.string(), z.unknown()),
      }),
    )
    .min(1)
    .max(50),
});

/** Fixed id for the web as a "device" in the push (it is only logged, never stored per row). */
export const WEB_DEVICE_ID = '01940000-0000-7000-8000-000000000000';

/**
 * POST /web/changes: creates, edits or soft-deletes (`deleted_at`) rows. The server stamps
 * `user_id` (from the session, never the body) and `updated_at` (its own clock), then the
 * normal push validates each row with the Zod schemas and saves it.
 */
export async function webChanges(
  userId: string,
  body: unknown,
  backend: SyncBackend,
  now: Date = new Date(),
): Promise<{ results: PushResult[] }> {
  const { changes } = webChangesSchema.parse(body);
  const stamp = now.toISOString();
  const stamped = changes.map(({ table, row }) => ({
    table,
    row: { ...row, user_id: userId, created_at: row.created_at ?? stamp, updated_at: stamp },
  }));
  const { results } = await push(userId, { deviceId: WEB_DEVICE_ID, changes: stamped }, backend);
  const invalid = results.find((r) => r.status === 'invalid');
  if (invalid && results.length === 1) {
    throw new ApiHttpError(
      400,
      'VALIDATION_ERROR',
      'reason' in invalid ? invalid.reason : 'Datos inválidos',
    );
  }
  return { results };
}

export type WebTable = (typeof WEB_TABLES)[number];
