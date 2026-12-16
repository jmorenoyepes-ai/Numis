import {
  anchorFrom,
  recurringOccurrenceId,
  recurringRuleSchema,
  parseCalendarDate,
  type RecurringRule,
  type RecurringSchedule,
} from '@numis/shared';
import { and, asc, eq, inArray, isNull } from 'drizzle-orm';
import { pendingConfirmations, recurringRules, transactions } from '@/db/schema';
import { nowIsoUtc } from '@/lib/clock';
import { deleteStamp, editStamp, newRowStamp, RepoError, type RepoContext } from './base';
import { categoriesRepo } from './categories';
import { pocketsRepo } from './pockets';
import { transactionsRepo, type TransactionRow } from './transactions';

export type RecurringRuleRow = typeof recurringRules.$inferSelect;
export type NewRecurringRule = Pick<
  RecurringRule,
  'label' | 'type' | 'amount' | 'category_id' | 'pocket_id' | 'frequency' | 'anchor_date'
> &
  Partial<Pick<RecurringRule, 'end_date' | 'auto_confirm'>>;
export type RecurringRulePatch = Partial<NewRecurringRule>;
export type PendingConfirmationRow = typeof pendingConfirmations.$inferSelect;

const mine = (ctx: RepoContext) => and(eq(recurringRules.user_id, ctx.userId), isNull(recurringRules.deleted_at));
const today = (ctx: RepoContext) => ctx.now?.() ?? new Date();

export const scheduleOf = (rule: Pick<RecurringRuleRow, 'frequency' | 'anchor_date' | 'end_date'>): RecurringSchedule => ({
  frequency: rule.frequency,
  anchorDate: rule.anchor_date,
  endDate: rule.end_date,
});

function checkReferences(ctx: RepoContext, rule: NewRecurringRule) {
  const category = categoriesRepo.get(ctx, rule.category_id);
  if (!category) throw new RepoError('INVALID_REFERENCE', 'Esa categoría no existe');
  if (category.kind !== rule.type) {
    throw new RepoError('INVALID_REFERENCE', rule.type === 'expense' ? 'Esa categoría es de ingresos' : 'Esa categoría es de gastos');
  }
  if (!pocketsRepo.get(ctx, rule.pocket_id)) throw new RepoError('INVALID_REFERENCE', 'Ese bolsillo no existe');
}

/** The scheduled day at local midnight, as an ISO instant (`occurred_at` and `updated_at` of an occurrence). */
const scheduledInstant = (date: string) => nowIsoUtc(parseCalendarDate(date));

/**
 * Movimientos recurrentes (HU-54, RF-SMART-05, 06). Each occurrence has a deterministic id
 * (`recurringOccurrenceId`), so two phones generating it write the same row.
 */
export const recurringRepo = {
  list(ctx: RepoContext): RecurringRuleRow[] {
    return ctx.db.select().from(recurringRules).where(mine(ctx)).orderBy(asc(recurringRules.created_at)).all();
  },

  get(ctx: RepoContext, id: string): RecurringRuleRow | undefined {
    return ctx.db.select().from(recurringRules).where(and(mine(ctx), eq(recurringRules.id, id))).get();
  },

  create(ctx: RepoContext, input: NewRecurringRule): RecurringRuleRow {
    const row = { ...newRowStamp(ctx), end_date: null, auto_confirm: true, paused_at: null, ...input };
    recurringRuleSchema.parse(row);
    checkReferences(ctx, row);
    return ctx.db.insert(recurringRules).values(row).returning().get();
  },

  /**
   * Edits apply from now on: occurrences already created keep their amount. Changing the
   * frequency or the day moves the rule to its next date, so past dates are never generated again.
   */
  update(ctx: RepoContext, id: string, patch: RecurringRulePatch): RecurringRuleRow {
    const current = this.get(ctx, id);
    if (!current) throw new RepoError('NOT_FOUND', 'Ese recurrente no existe');
    const next = { ...current, ...patch };
    const scheduleChanged = next.frequency !== current.frequency || next.anchor_date !== current.anchor_date;
    if (scheduleChanged) next.anchor_date = anchorFrom(scheduleOf({ ...next, end_date: null }), today(ctx));
    recurringRuleSchema.parse(next);
    checkReferences(ctx, next);
    return ctx.db
      .update(recurringRules)
      .set({ ...patch, anchor_date: next.anchor_date, ...editStamp(ctx) })
      .where(eq(recurringRules.id, id))
      .returning()
      .get();
  },

  /** While paused, nothing is generated (RF-SMART-05). */
  pause(ctx: RepoContext, id: string): RecurringRuleRow {
    if (!this.get(ctx, id)) throw new RepoError('NOT_FOUND', 'Ese recurrente no existe');
    return ctx.db
      .update(recurringRules)
      .set({ paused_at: nowIsoUtc(today(ctx)), ...editStamp(ctx) })
      .where(eq(recurringRules.id, id))
      .returning()
      .get();
  },

  /** Resumes from the next date: what fell during the pause is not charged. */
  resume(ctx: RepoContext, id: string): RecurringRuleRow {
    const rule = this.get(ctx, id);
    if (!rule) throw new RepoError('NOT_FOUND', 'Ese recurrente no existe');
    const anchor = anchorFrom({ ...scheduleOf(rule), endDate: null }, today(ctx));
    return ctx.db
      .update(recurringRules)
      .set({ paused_at: null, anchor_date: anchor, ...editStamp(ctx) })
      .where(eq(recurringRules.id, id))
      .returning()
      .get();
  },

  /** Deletes the rule; movements it already created stay. */
  remove(ctx: RepoContext, id: string): void {
    if (!this.get(ctx, id)) throw new RepoError('NOT_FOUND', 'Ese recurrente no existe');
    ctx.db.update(recurringRules).set(deleteStamp(ctx)).where(eq(recurringRules.id, id)).run();
    ctx.db.delete(pendingConfirmations).where(eq(pendingConfirmations.recurring_rule_id, id)).run();
  },

  /** Ids of the occurrences that already exist for a rule, deleted ones included (a deletion must stick). */
  existingOccurrenceIds(ctx: RepoContext, ruleId: string): Set<string> {
    const created = ctx.db
      .select({ id: transactions.id })
      .from(transactions)
      .where(and(eq(transactions.user_id, ctx.userId), eq(transactions.recurring_rule_id, ruleId)))
      .all();
    const pending = ctx.db
      .select({ id: pendingConfirmations.id })
      .from(pendingConfirmations)
      .where(eq(pendingConfirmations.recurring_rule_id, ruleId))
      .all();
    return new Set([...created, ...pending].map((r) => r.id));
  },

  /** Creates one occurrence as a movement. `updated_at` is the scheduled day (docs/05): a deletion on another phone wins. */
  createOccurrence(
    ctx: RepoContext,
    rule: RecurringRuleRow,
    date: string,
    { amount = rule.amount, deleted = false }: { amount?: number; deleted?: boolean } = {},
  ): TransactionRow {
    const at = scheduledInstant(date);
    const deletedAt = deleted ? nowIsoUtc(today(ctx)) : null;
    return transactionsRepo.create(
      ctx,
      {
      type: rule.type,
      amount,
      category_id: rule.category_id,
      pocket_id: rule.pocket_id,
      note: rule.label,
      occurred_at: at,
      source: 'recurring',
      },
      { id: recurringOccurrenceId(rule.id, date), recurring_rule_id: rule.id, updated_at: deletedAt ?? at, deleted_at: deletedAt },
    );
  },

  // ── "Por confirmar" (RF-SMART-06): local only, one row per occurrence ──────

  addPending(ctx: RepoContext, rule: RecurringRuleRow, date: string): void {
    ctx.db
      .insert(pendingConfirmations)
      .values({ id: recurringOccurrenceId(rule.id, date), recurring_rule_id: rule.id, scheduled_for: date, created_at: nowIsoUtc(today(ctx)) })
      .onConflictDoNothing()
      .run();
  },

  /**
   * Occurrences waiting for the user, oldest first. One confirmed or dismissed on another
   * phone arrives as a movement with the same id and leaves this list by itself.
   */
  pending(ctx: RepoContext): (PendingConfirmationRow & { rule: RecurringRuleRow })[] {
    const rules = new Map(this.list(ctx).map((r) => [r.id, r]));
    const rows = ctx.db.select().from(pendingConfirmations).orderBy(asc(pendingConfirmations.scheduled_for)).all();
    const ids = rows.map((r) => r.id);
    const resolved = new Set(
      ids.length === 0
        ? []
        : ctx.db.select({ id: transactions.id }).from(transactions).where(inArray(transactions.id, ids)).all().map((r) => r.id),
    );
    return rows.flatMap((row) => {
      const rule = rules.get(row.recurring_rule_id);
      return rule && !resolved.has(row.id) ? [{ ...row, rule }] : [];
    });
  },

  /** "Sí, ya lo pagué": creates the movement, with the real amount if it changed (e.g. the water bill). */
  confirm(ctx: RepoContext, pendingId: string, amount?: number): TransactionRow {
    const item = this.pending(ctx).find((p) => p.id === pendingId);
    if (!item) throw new RepoError('NOT_FOUND', 'Ese pendiente ya no existe');
    const tx = this.createOccurrence(ctx, item.rule, item.scheduled_for, { amount });
    ctx.db.delete(pendingConfirmations).where(eq(pendingConfirmations.id, pendingId)).run();
    return tx;
  },

  /** "Esta vez no": leaves a deleted movement with the same id, so no phone generates it again. */
  dismiss(ctx: RepoContext, pendingId: string): void {
    const item = this.pending(ctx).find((p) => p.id === pendingId);
    if (!item) throw new RepoError('NOT_FOUND', 'Ese pendiente ya no existe');
    this.createOccurrence(ctx, item.rule, item.scheduled_for, { deleted: true });
    ctx.db.delete(pendingConfirmations).where(eq(pendingConfirmations.id, pendingId)).run();
  },
};
