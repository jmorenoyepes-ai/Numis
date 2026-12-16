import { quickTemplateSchema, type QuickTemplate } from '@numis/shared';
import { and, asc, eq, isNull } from 'drizzle-orm';
import { quickTemplates } from '@/db/schema';
import { deleteStamp, editStamp, newRowStamp, RepoError, sameName, type RepoContext } from './base';
import { categoriesRepo } from './categories';
import { pocketsRepo } from './pockets';

export type QuickTemplateRow = typeof quickTemplates.$inferSelect;
export type NewQuickTemplate = Pick<QuickTemplate, 'label' | 'type' | 'amount' | 'category_id' | 'pocket_id'>;
export type QuickTemplatePatch = Partial<NewQuickTemplate>;

const mine = (ctx: RepoContext) => and(eq(quickTemplates.user_id, ctx.userId), isNull(quickTemplates.deleted_at));

function checkReferences(ctx: RepoContext, t: NewQuickTemplate) {
  const category = categoriesRepo.get(ctx, t.category_id);
  if (!category) throw new RepoError('INVALID_REFERENCE', 'Esa categoría no existe');
  if (category.kind !== t.type) {
    throw new RepoError('INVALID_REFERENCE', t.type === 'expense' ? 'Esa categoría es de ingresos' : 'Esa categoría es de gastos');
  }
  if (!pocketsRepo.get(ctx, t.pocket_id)) throw new RepoError('INVALID_REFERENCE', 'Ese bolsillo no existe');
}

/** Atajos favoritos (HU-40, RF-FAST-01): a template that registers a movement with one tap. */
export const quickTemplatesRepo = {
  /** In the user's order (the first two also go to the icon's quick actions, RF-FAST-02). */
  list(ctx: RepoContext): QuickTemplateRow[] {
    return ctx.db
      .select()
      .from(quickTemplates)
      .where(mine(ctx))
      .orderBy(asc(quickTemplates.sort_order), asc(quickTemplates.created_at))
      .all();
  },

  get(ctx: RepoContext, id: string): QuickTemplateRow | undefined {
    return ctx.db.select().from(quickTemplates).where(and(mine(ctx), eq(quickTemplates.id, id))).get();
  },

  create(ctx: RepoContext, input: NewQuickTemplate): QuickTemplateRow {
    const row = { ...newRowStamp(ctx), sort_order: this.list(ctx).length, ...input };
    quickTemplateSchema.parse(row);
    checkReferences(ctx, row);
    if (this.list(ctx).some((t) => sameName(t.label, row.label))) {
      throw new RepoError('DUPLICATE_NAME', `Ya tienes un favorito llamado ${row.label}`);
    }
    return ctx.db.insert(quickTemplates).values(row).returning().get();
  },

  update(ctx: RepoContext, id: string, patch: QuickTemplatePatch): QuickTemplateRow {
    const current = this.get(ctx, id);
    if (!current) throw new RepoError('NOT_FOUND', 'Ese favorito no existe');
    const next = { ...current, ...patch };
    quickTemplateSchema.parse(next);
    checkReferences(ctx, next);
    if (patch.label !== undefined && this.list(ctx).some((t) => t.id !== id && sameName(t.label, next.label))) {
      throw new RepoError('DUPLICATE_NAME', `Ya tienes un favorito llamado ${next.label}`);
    }
    return ctx.db
      .update(quickTemplates)
      .set({ ...patch, ...editStamp(ctx) })
      .where(eq(quickTemplates.id, id))
      .returning()
      .get();
  },

  /** Saves a new order (drag to reorder). Only the rows whose position changed are marked for sync. */
  reorder(ctx: RepoContext, ids: readonly string[]): void {
    const current = new Map(this.list(ctx).map((t) => [t.id, t]));
    ids.forEach((id, index) => {
      const row = current.get(id);
      if (row && row.sort_order !== index) {
        ctx.db.update(quickTemplates).set({ sort_order: index, ...editStamp(ctx) }).where(eq(quickTemplates.id, id)).run();
      }
    });
  },

  remove(ctx: RepoContext, id: string): void {
    if (!this.get(ctx, id)) throw new RepoError('NOT_FOUND', 'Ese favorito no existe');
    ctx.db.update(quickTemplates).set(deleteStamp(ctx)).where(eq(quickTemplates.id, id)).run();
  },
};
