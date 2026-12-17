import { pocketBalances, totalBalance, transactionSchema, type CsvMovement, type Transaction } from '@numis/shared';
import { and, count, desc, eq, gte, inArray, isNotNull, isNull, lt, max, or, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/sqlite-core';
import { categories, goals, pockets, transactions } from '@/db/schema';
import { deleteStamp, editStamp, newRowStamp, RepoError, type RepoContext } from './base';
import { categoriesRepo } from './categories';
import { pocketsRepo } from './pockets';

export type TransactionRow = typeof transactions.$inferSelect;
type Editable = Pick<
  Transaction,
  'type' | 'amount' | 'pocket_id' | 'to_pocket_id' | 'category_id' | 'goal_id' | 'note' | 'occurred_at' | 'source'
>;
/** What a screen gives to register a movement. Missing optional columns default to null. */
export type NewTransaction = Pick<Editable, 'type' | 'amount' | 'pocket_id'> &
  Partial<Omit<Editable, 'type' | 'amount' | 'pocket_id'>>;
export type TransactionPatch = Partial<Editable>;

/** Filters of the movements list (RF-TX-07). Dates are ISO instants: `from` inclusive, `to` exclusive. */
export interface TransactionFilters {
  from?: string;
  to?: string;
  pocketId?: string;
  categoryId?: string;
  /** Deposits and withdrawals of one goal (HU-33). */
  goalId?: string;
  types?: Transaction['type'][];
  /** Text inside the description, ignoring case ("empanada" finds "Empanada"). */
  search?: string;
  limit?: number;
  offset?: number;
}

/** LIKE pattern that takes the user's text literally (% and _ are not wildcards). */
const contains = (text: string) => `%${text.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;

const mine = (ctx: RepoContext) => and(eq(transactions.user_id, ctx.userId), isNull(transactions.deleted_at));

/** Exists and is not archived (so it can still be offered in pickers). */
const isActive = (row: { archived_at: string | null } | undefined) => row !== undefined && row.archived_at === null;

/** Checks that what the movement points to exists and fits its type (beyond the Zod shape). */
function checkReferences(ctx: RepoContext, tx: Editable) {
  const fail = (message: string): never => {
    throw new RepoError('INVALID_REFERENCE', message);
  };
  if (!pocketsRepo.get(ctx, tx.pocket_id)) fail('Ese bolsillo no existe');
  if (tx.to_pocket_id !== null && !pocketsRepo.get(ctx, tx.to_pocket_id)) fail('El bolsillo de destino no existe');
  if (tx.category_id !== null) {
    const category = categoriesRepo.get(ctx, tx.category_id);
    if (!category) fail('Esa categoría no existe');
    else if (category.kind !== tx.type) {
      fail(tx.type === 'expense' ? 'Esa categoría es de ingresos' : 'Esa categoría es de gastos');
    }
  }
  if (tx.goal_id !== null) {
    const goal = ctx.db
      .select({ id: goals.id })
      .from(goals)
      .where(and(eq(goals.id, tx.goal_id), eq(goals.user_id, ctx.userId), isNull(goals.deleted_at)))
      .get();
    if (!goal) fail('Esa meta no existe');
  }
}

/** Movimientos (HU-07, HU-08, HU-09). Every write marks the row `pending` for sync. */
export const transactionsRepo = {
  get(ctx: RepoContext, id: string): TransactionRow | undefined {
    return ctx.db.select().from(transactions).where(and(mine(ctx), eq(transactions.id, id))).get();
  },

  /**
   * Newest first (RF-TX-07). A pocket filter also finds transfers that arrive to it.
   * Page with `limit`/`offset`; ties on the same instant keep a stable order by id.
   */
  list(ctx: RepoContext, filters: TransactionFilters = {}): TransactionRow[] {
    const { from, to, pocketId, categoryId, goalId, types, limit = 50, offset = 0 } = filters;
    const search = filters.search?.trim();
    return ctx.db
      .select()
      .from(transactions)
      .where(
        and(
          mine(ctx),
          from ? gte(transactions.occurred_at, from) : undefined,
          to ? lt(transactions.occurred_at, to) : undefined,
          pocketId ? or(eq(transactions.pocket_id, pocketId), eq(transactions.to_pocket_id, pocketId)) : undefined,
          categoryId ? eq(transactions.category_id, categoryId) : undefined,
          goalId ? eq(transactions.goal_id, goalId) : undefined,
          types?.length ? inArray(transactions.type, types) : undefined,
          search ? sql`${transactions.note} like ${contains(search)} escape '\\'` : undefined,
        ),
      )
      .orderBy(desc(transactions.occurred_at), desc(transactions.id))
      .limit(limit)
      .offset(offset)
      .all();
  },

  /**
   * Income and expenses in [from, to) with only what reports need (RF-REP-07: computed
   * locally). Not paged: a report needs every movement of its period.
   */
  forReport(ctx: RepoContext, from: string, to: string) {
    return ctx.db
      .select({
        type: transactions.type,
        amount: transactions.amount,
        occurred_at: transactions.occurred_at,
        deleted_at: transactions.deleted_at,
        pocket_id: transactions.pocket_id,
        category_id: transactions.category_id,
      })
      .from(transactions)
      .where(
        and(
          mine(ctx),
          inArray(transactions.type, ['income', 'expense']),
          gte(transactions.occurred_at, from),
          lt(transactions.occurred_at, to),
        ),
      )
      .all();
  },

  /**
   * Every movement in [from, to) with the names the CSV shows (RF-AUTH-10). Archived pockets,
   * categories and goals keep their name. Not paged: the file has everything in the range.
   */
  forExport(ctx: RepoContext, range: { from?: string; to?: string } = {}): CsvMovement[] {
    const toPocket = alias(pockets, 'to_pocket');
    return ctx.db
      .select({
        type: transactions.type,
        amount: transactions.amount,
        occurred_at: transactions.occurred_at,
        note: transactions.note,
        category: categories.name,
        pocket: pockets.name,
        to_pocket: toPocket.name,
        goal: goals.name,
      })
      .from(transactions)
      .innerJoin(pockets, eq(pockets.id, transactions.pocket_id))
      .leftJoin(toPocket, eq(toPocket.id, transactions.to_pocket_id))
      .leftJoin(categories, eq(categories.id, transactions.category_id))
      .leftJoin(goals, eq(goals.id, transactions.goal_id))
      .where(
        and(
          mine(ctx),
          range.from ? gte(transactions.occurred_at, range.from) : undefined,
          range.to ? lt(transactions.occurred_at, range.to) : undefined,
        ),
      )
      .orderBy(transactions.occurred_at)
      .all();
  },

  /** Moves money between two of the user's pockets (RF-POCKET-05). Not income nor expense. */
  transfer(
    ctx: RepoContext,
    input: { fromPocketId: string; toPocketId: string; amount: number; note?: string | null; occurred_at?: string },
  ): TransactionRow {
    if (input.fromPocketId === input.toPocketId) {
      throw new RepoError('INVALID_REFERENCE', 'Elige dos bolsillos distintos');
    }
    return this.create(ctx, {
      type: 'transfer',
      amount: input.amount,
      pocket_id: input.fromPocketId,
      to_pocket_id: input.toPocketId,
      note: input.note ?? null,
      ...(input.occurred_at ? { occurred_at: input.occurred_at } : {}),
    });
  },

  /**
   * Category and pocket of the last movement of this kind (RF-TX-03), skipping any that
   * were archived or deleted since. Null when there is nothing usable yet.
   */
  lastUsed(ctx: RepoContext, kind: 'expense' | 'income'): { categoryId: string | null; pocketId: string | null } {
    const recent = this.list(ctx, { types: [kind], limit: 20 });
    const category = recent.find((t) => t.category_id !== null && isActive(categoriesRepo.get(ctx, t.category_id)));
    const pocket = recent.find((t) => isActive(pocketsRepo.get(ctx, t.pocket_id)));
    return { categoryId: category?.category_id ?? null, pocketId: pocket?.pocket_id ?? null };
  },

  /**
   * Ids of the most used active categories of this kind (RF-TX-03: the 6 chips), the most
   * recently used first on a tie. Categories never used come after, in the user's order.
   */
  topCategoryIds(ctx: RepoContext, kind: 'expense' | 'income', size = 6): string[] {
    const used = ctx.db
      .select({ id: transactions.category_id, uses: count(), last: max(transactions.occurred_at) })
      .from(transactions)
      .where(and(mine(ctx), eq(transactions.type, kind), isNotNull(transactions.category_id)))
      .groupBy(transactions.category_id)
      .orderBy(desc(count()), desc(max(transactions.occurred_at)))
      .all();
    const active = new Set(categoriesRepo.list(ctx, { kind }).map((c) => c.id));
    const ranked = used.map((u) => u.id).filter((id): id is string => id !== null && active.has(id));
    const rest = [...active].filter((id) => !ranked.includes(id));
    return [...ranked, ...rest].slice(0, size);
  },

  /**
   * `fixed` is only for recurring occurrences: their deterministic id, the rule and the
   * scheduled day as `updated_at` (docs/05 › Recurrentes sin duplicados).
   */
  create(
    ctx: RepoContext,
    input: NewTransaction,
    fixed: Partial<Pick<TransactionRow, 'id' | 'updated_at' | 'deleted_at' | 'recurring_rule_id'>> = {},
  ): TransactionRow {
    const stamp = newRowStamp(ctx);
    const row = {
      ...stamp,
      to_pocket_id: null,
      category_id: null,
      goal_id: null,
      note: null,
      occurred_at: stamp.created_at,
      source: 'manual' as const,
      recurring_rule_id: null,
      ...input,
      ...fixed,
    };
    transactionSchema.parse(row);
    checkReferences(ctx, row);
    return ctx.db.insert(transactions).values(row).returning().get();
  },

  /** Edits keep the same id; the whole result is validated again. */
  update(ctx: RepoContext, id: string, patch: TransactionPatch): TransactionRow {
    const current = this.get(ctx, id);
    if (!current) throw new RepoError('NOT_FOUND', 'Ese movimiento no existe');
    const next = { ...current, ...patch };
    transactionSchema.parse(next);
    checkReferences(ctx, next);
    return ctx.db
      .update(transactions)
      .set({ ...patch, ...editStamp(ctx) })
      .where(eq(transactions.id, id))
      .returning()
      .get();
  },

  /** Soft delete; `restore` undoes it (the "Deshacer" of the toast). */
  remove(ctx: RepoContext, id: string): void {
    if (!this.get(ctx, id)) throw new RepoError('NOT_FOUND', 'Ese movimiento no existe');
    ctx.db.update(transactions).set(deleteStamp(ctx)).where(eq(transactions.id, id)).run();
  },

  restore(ctx: RepoContext, id: string): TransactionRow {
    const row = ctx.db
      .update(transactions)
      .set({ deleted_at: null, ...editStamp(ctx) })
      .where(and(eq(transactions.id, id), eq(transactions.user_id, ctx.userId)))
      .returning()
      .get();
    if (!row) throw new RepoError('NOT_FOUND', 'Ese movimiento no existe');
    return row;
  },

  /** Balance of each pocket and the total (docs/05). Computed on every call, never stored. */
  balances(ctx: RepoContext) {
    const pockets = pocketsRepo.list(ctx, { includeArchived: true });
    const rows = ctx.db
      .select({
        type: transactions.type,
        amount: transactions.amount,
        pocket_id: transactions.pocket_id,
        to_pocket_id: transactions.to_pocket_id,
        deleted_at: transactions.deleted_at,
      })
      .from(transactions)
      .where(mine(ctx))
      .all();
    const byPocket = pocketBalances(pockets, rows);
    return { byPocket, total: totalBalance(pockets, byPocket) };
  },
};
