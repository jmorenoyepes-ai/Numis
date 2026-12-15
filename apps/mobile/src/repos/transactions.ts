import { pocketBalances, totalBalance, transactionSchema, type Transaction } from '@numis/shared';
import { and, desc, eq, gte, isNull, lt } from 'drizzle-orm';
import { goals, transactions } from '@/db/schema';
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

const mine = (ctx: RepoContext) => and(eq(transactions.user_id, ctx.userId), isNull(transactions.deleted_at));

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

  /** Newest first. `from`/`to` are ISO instants (from inclusive, to exclusive). */
  list(ctx: RepoContext, { from, to, pocketId, limit = 50 }: { from?: string; to?: string; pocketId?: string; limit?: number } = {}) {
    return ctx.db
      .select()
      .from(transactions)
      .where(
        and(
          mine(ctx),
          from ? gte(transactions.occurred_at, from) : undefined,
          to ? lt(transactions.occurred_at, to) : undefined,
          pocketId ? eq(transactions.pocket_id, pocketId) : undefined,
        ),
      )
      .orderBy(desc(transactions.occurred_at), desc(transactions.id))
      .limit(limit)
      .all();
  },

  create(ctx: RepoContext, input: NewTransaction): TransactionRow {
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
