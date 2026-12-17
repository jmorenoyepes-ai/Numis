import { newId } from '@numis/shared';
import { sql } from 'drizzle-orm';
import type { Db } from '@/db/database';
import { nowIsoUtc } from '@/lib/clock';

/** What every repository needs: the database, the signed-in user and a clock (injectable for tests). */
export interface RepoContext {
  db: Db;
  userId: string;
  now?: () => Date;
}

export type RepoErrorCode =
  | 'NOT_FOUND'
  | 'DUPLICATE_NAME'
  | 'INVALID_REFERENCE'
  | 'NOT_ENOUGH_MONEY'
  | 'GOAL_HAS_MONEY'
  | 'GOAL_EXCEEDED'
  | 'POCKET_HAS_MOVEMENTS';

/** Error a screen can turn into a friendly message (the code says which one). */
export class RepoError extends Error {
  constructor(
    readonly code: RepoErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'RepoError';
  }
}

const now = (ctx: RepoContext) => nowIsoUtc(ctx.now?.() ?? new Date());

/** Columns of a new synced row (docs/06 › Escribir localmente). */
export function newRowStamp(ctx: RepoContext) {
  const at = now(ctx);
  return {
    id: newId(),
    user_id: ctx.userId,
    created_at: at,
    updated_at: at,
    deleted_at: null,
    server_version: null,
    sync_status: 'pending' as const,
    local_version: 1,
  };
}

/** Columns every local edit sets: so no screen can "forget" to mark it for sync. */
export function editStamp(ctx: RepoContext) {
  return {
    updated_at: now(ctx),
    sync_status: 'pending' as const,
    local_version: sql`local_version + 1`,
  };
}

/** Soft delete (CLAUDE.md, regla 3): never DELETE in synced tables. */
export function deleteStamp(ctx: RepoContext) {
  return { ...editStamp(ctx), deleted_at: now(ctx) };
}

/** Names are compared ignoring case and surrounding spaces ("nequi " = "Nequi"). */
export const sameName = (a: string, b: string) => a.trim().toLocaleLowerCase('es') === b.trim().toLocaleLowerCase('es');
