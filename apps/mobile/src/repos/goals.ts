import { formatCOP, goalSchema, savedByGoal, type Goal } from '@numis/shared';
import { and, asc, eq, inArray, isNull } from 'drizzle-orm';
import { goals, transactions } from '@/db/schema';
import { deleteStamp, editStamp, newRowStamp, RepoError, type RepoContext } from './base';
import { pocketsRepo } from './pockets';
import { transactionsRepo, type TransactionRow } from './transactions';

export type GoalRow = typeof goals.$inferSelect;
export type NewGoal = Pick<Goal, 'name' | 'target_amount' | 'icon' | 'color'> & Partial<Pick<Goal, 'purpose' | 'deadline'>>;
/** Extend the deadline or adjust the amount (RF-GOAL-05) and any other edit. */
export type GoalPatch = Partial<NewGoal>;

export interface GoalMoneyInput {
  goalId: string;
  pocketId: string;
  amount: number;
  note?: string | null;
  /** `roundup` when it comes from the round-up to a goal (RF-SMART-04). */
  source?: 'manual' | 'roundup';
}

const mine = (ctx: RepoContext) => and(eq(goals.user_id, ctx.userId), isNull(goals.deleted_at));

/**
 * Metas (HU-32..35). What a goal has saved and its state are computed from its deposits
 * and withdrawals, never stored (CLAUDE.md, regla 6). Money in and out of a goal are
 * movements, so pocket balances follow by themselves (RF-GOAL-02).
 */
export const goalsRepo = {
  /** Goals in the order they were created. `includeArchived` also returns archived ones. */
  list(ctx: RepoContext, { includeArchived = false } = {}): GoalRow[] {
    return ctx.db
      .select()
      .from(goals)
      .where(includeArchived ? mine(ctx) : and(mine(ctx), isNull(goals.archived_at)))
      .orderBy(asc(goals.created_at), asc(goals.id))
      .all();
  },

  get(ctx: RepoContext, id: string): GoalRow | undefined {
    return ctx.db.select().from(goals).where(and(mine(ctx), eq(goals.id, id))).get();
  },

  /** Saved in each goal (goals with nothing saved are not in the map). */
  savedAll(ctx: RepoContext): Map<string, number> {
    const rows = ctx.db
      .select({ type: transactions.type, amount: transactions.amount, goal_id: transactions.goal_id, deleted_at: transactions.deleted_at })
      .from(transactions)
      .where(
        and(
          eq(transactions.user_id, ctx.userId),
          isNull(transactions.deleted_at),
          inArray(transactions.type, ['goal_deposit', 'goal_withdrawal']),
        ),
      )
      .all();
    return savedByGoal(rows);
  },

  saved(ctx: RepoContext, id: string): number {
    return this.savedAll(ctx).get(id) ?? 0;
  },

  create(ctx: RepoContext, input: NewGoal): GoalRow {
    const row = { ...newRowStamp(ctx), purpose: null, deadline: null, archived_at: null, ...input };
    goalSchema.parse(row);
    return ctx.db.insert(goals).values(row).returning().get();
  },

  update(ctx: RepoContext, id: string, patch: GoalPatch): GoalRow {
    const current = this.get(ctx, id);
    if (!current) throw new RepoError('NOT_FOUND', 'Esa meta no existe');
    goalSchema.parse({ ...current, ...patch });
    return ctx.db.update(goals).set({ ...patch, ...editStamp(ctx) }).where(eq(goals.id, id)).returning().get();
  },

  /**
   * How much can go into the goal from that pocket now: what the pocket has and what the goal
   * still lacks, the smaller of the two (RF-GOAL-08). 0 when nothing fits.
   */
  room(ctx: RepoContext, goalId: string, pocketId: string): { pocket: number; goal: number; max: number } {
    const goal = this.get(ctx, goalId);
    const pocket = Math.max(0, transactionsRepo.balances(ctx).byPocket.get(pocketId) ?? 0);
    const lacking = goal ? Math.max(0, goal.target_amount - this.saved(ctx, goal.id)) : 0;
    return { pocket, goal: lacking, max: Math.min(pocket, lacking) };
  },

  /**
   * Puts money in the goal from a pocket (HU-33). `completed` is true when this deposit
   * reached the target, so the screen shows the celebration (HU-35).
   * Never more than the pocket has nor more than the goal lacks (RF-GOAL-08).
   */
  deposit(ctx: RepoContext, input: GoalMoneyInput): { transaction: TransactionRow; completed: boolean } {
    const goal = this.get(ctx, input.goalId);
    if (!goal) throw new RepoError('NOT_FOUND', 'Esa meta no existe');
    if (goal.archived_at !== null) throw new RepoError('INVALID_REFERENCE', 'Esa meta está archivada');
    const room = this.room(ctx, goal.id, input.pocketId);
    if (input.amount > room.pocket) {
      const pocketName = pocketsRepo.get(ctx, input.pocketId)?.name ?? 'ese bolsillo';
      throw new RepoError(
        'NOT_ENOUGH_MONEY',
        room.pocket === 0 ? `${pocketName} no tiene plata` : `En ${pocketName} solo hay ${formatCOP(room.pocket)}`,
      );
    }
    if (input.amount > room.goal) {
      throw new RepoError(
        'GOAL_EXCEEDED',
        room.goal === 0 ? `${goal.name} ya está cumplida` : `A ${goal.name} solo le faltan ${formatCOP(room.goal)}`,
      );
    }
    const before = this.saved(ctx, goal.id);
    const transaction = transactionsRepo.create(ctx, {
      type: 'goal_deposit',
      amount: input.amount,
      pocket_id: input.pocketId,
      goal_id: goal.id,
      note: input.note ?? null,
      ...(input.source ? { source: input.source } : {}),
    });
    const after = before + input.amount;
    return { transaction, completed: before < goal.target_amount && after >= goal.target_amount };
  },

  /** Takes money out of the goal into a pocket (HU-33). Never more than what the goal has. */
  withdraw(ctx: RepoContext, input: GoalMoneyInput): TransactionRow {
    const goal = this.get(ctx, input.goalId);
    if (!goal) throw new RepoError('NOT_FOUND', 'Esa meta no existe');
    const saved = this.saved(ctx, goal.id);
    if (input.amount > saved) {
      throw new RepoError('NOT_ENOUGH_MONEY', saved === 0 ? 'Esta meta no tiene plata' : `En esta meta solo hay ${formatCOP(saved)}`);
    }
    return transactionsRepo.create(ctx, {
      type: 'goal_withdrawal',
      amount: input.amount,
      pocket_id: input.pocketId,
      goal_id: goal.id,
      note: input.note ?? null,
    });
  },

  /** A goal with money can't be archived nor deleted: first withdraw it to a pocket (RF-GOAL-07). */
  assertEmpty(ctx: RepoContext, id: string): void {
    const saved = this.saved(ctx, id);
    if (saved > 0) throw new RepoError('GOAL_HAS_MONEY', `Primero pasa los ${formatCOP(saved)} de la meta a un bolsillo`);
  },

  archive(ctx: RepoContext, id: string, archived = true): GoalRow {
    if (!this.get(ctx, id)) throw new RepoError('NOT_FOUND', 'Esa meta no existe');
    if (archived) this.assertEmpty(ctx, id);
    const stamp = editStamp(ctx);
    return ctx.db
      .update(goals)
      .set({ archived_at: archived ? stamp.updated_at : null, ...stamp })
      .where(eq(goals.id, id))
      .returning()
      .get();
  },

  remove(ctx: RepoContext, id: string): void {
    if (!this.get(ctx, id)) throw new RepoError('NOT_FOUND', 'Esa meta no existe');
    this.assertEmpty(ctx, id);
    ctx.db.update(goals).set(deleteStamp(ctx)).where(eq(goals.id, id)).run();
  },
};
