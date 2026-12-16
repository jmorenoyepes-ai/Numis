import { budgetSchema, type Budget } from '@numis/shared';
import { and, desc, eq, isNull } from 'drizzle-orm';
import { budgets } from '@/db/schema';
import { deleteStamp, editStamp, newRowStamp, RepoError, type RepoContext } from './base';
import { categoriesRepo } from './categories';

export type BudgetRow = typeof budgets.$inferSelect;
export type BudgetInput = Pick<Budget, 'category_id' | 'period' | 'amount'>;

const mine = (ctx: RepoContext) => and(eq(budgets.user_id, ctx.userId), isNull(budgets.deleted_at));

/**
 * Presupuestos por categoría (HU-50, RF-SMART-01). One active budget per category: if two
 * arrive through sync (one per phone), the most recently edited wins (docs/05 › budgets).
 */
export const budgetsRepo = {
  list(ctx: RepoContext): BudgetRow[] {
    const rows = ctx.db.select().from(budgets).where(mine(ctx)).orderBy(desc(budgets.updated_at)).all();
    const seen = new Set<string>();
    return rows.filter((b) => !seen.has(b.category_id) && seen.add(b.category_id) !== undefined);
  },

  forCategory(ctx: RepoContext, categoryId: string): BudgetRow | undefined {
    return this.list(ctx).find((b) => b.category_id === categoryId);
  },

  /** Creates the category's budget, or edits it if it already has one. */
  set(ctx: RepoContext, input: BudgetInput): BudgetRow {
    const category = categoriesRepo.get(ctx, input.category_id);
    if (!category) throw new RepoError('INVALID_REFERENCE', 'Esa categoría no existe');
    if (category.kind !== 'expense') throw new RepoError('INVALID_REFERENCE', 'Solo las categorías de gastos tienen presupuesto');

    const current = this.forCategory(ctx, input.category_id);
    if (!current) {
      const row = { ...newRowStamp(ctx), ...input };
      budgetSchema.parse(row);
      return ctx.db.insert(budgets).values(row).returning().get();
    }
    budgetSchema.parse({ ...current, ...input });
    return ctx.db
      .update(budgets)
      .set({ period: input.period, amount: input.amount, ...editStamp(ctx) })
      .where(eq(budgets.id, current.id))
      .returning()
      .get();
  },

  /** Removes the category's budget (and any duplicate that came through sync). */
  remove(ctx: RepoContext, categoryId: string): void {
    const rows = ctx.db.select().from(budgets).where(and(mine(ctx), eq(budgets.category_id, categoryId))).all();
    if (rows.length === 0) throw new RepoError('NOT_FOUND', 'Esa categoría no tiene presupuesto');
    for (const row of rows) ctx.db.update(budgets).set(deleteStamp(ctx)).where(eq(budgets.id, row.id)).run();
  },
};
