import { categorySchema, type Category } from '@numis/shared';
import { and, asc, eq, isNull } from 'drizzle-orm';
import { categories } from '@/db/schema';
import { deleteStamp, editStamp, newRowStamp, RepoError, sameName, type RepoContext } from './base';

export type CategoryRow = typeof categories.$inferSelect;
export type CategoryKind = Category['kind'];
export type NewCategory = Pick<Category, 'name' | 'kind' | 'icon' | 'color'> & Partial<Pick<Category, 'sort_order'>>;
export type CategoryPatch = Partial<Omit<NewCategory, 'kind'>>;

const mine = (ctx: RepoContext) => and(eq(categories.user_id, ctx.userId), isNull(categories.deleted_at));

/** Categorías (HU-06). The name doesn't repeat within the same kind (docs/05). */
export const categoriesRepo = {
  list(ctx: RepoContext, { kind, includeArchived = false }: { kind?: CategoryKind; includeArchived?: boolean } = {}) {
    return ctx.db
      .select()
      .from(categories)
      .where(
        and(
          mine(ctx),
          kind ? eq(categories.kind, kind) : undefined,
          includeArchived ? undefined : isNull(categories.archived_at),
        ),
      )
      .orderBy(asc(categories.sort_order), asc(categories.created_at))
      .all();
  },

  get(ctx: RepoContext, id: string): CategoryRow | undefined {
    return ctx.db.select().from(categories).where(and(mine(ctx), eq(categories.id, id))).get();
  },

  nameTaken(ctx: RepoContext, kind: CategoryKind, name: string, exceptId?: string): boolean {
    return this.list(ctx, { kind, includeArchived: true }).some((c) => c.id !== exceptId && sameName(c.name, name));
  },

  create(ctx: RepoContext, input: NewCategory): CategoryRow {
    const row = {
      ...newRowStamp(ctx),
      sort_order: this.list(ctx, { kind: input.kind, includeArchived: true }).length,
      archived_at: null,
      ...input,
    };
    categorySchema.parse(row);
    if (this.nameTaken(ctx, row.kind, row.name)) {
      throw new RepoError('DUPLICATE_NAME', `Ya tienes una categoría llamada ${row.name}`);
    }
    return ctx.db.insert(categories).values(row).returning().get();
  },

  /** The kind can't change: past movements would stop matching it. */
  update(ctx: RepoContext, id: string, patch: CategoryPatch): CategoryRow {
    const current = this.get(ctx, id);
    if (!current) throw new RepoError('NOT_FOUND', 'Esa categoría no existe');
    categorySchema.parse({ ...current, ...patch });
    if (patch.name !== undefined && this.nameTaken(ctx, current.kind, patch.name, id)) {
      throw new RepoError('DUPLICATE_NAME', `Ya tienes una categoría llamada ${patch.name}`);
    }
    return ctx.db
      .update(categories)
      .set({ ...patch, ...editStamp(ctx) })
      .where(eq(categories.id, id))
      .returning()
      .get();
  },

  archive(ctx: RepoContext, id: string, archived = true): CategoryRow {
    if (!this.get(ctx, id)) throw new RepoError('NOT_FOUND', 'Esa categoría no existe');
    const stamp = editStamp(ctx);
    return ctx.db
      .update(categories)
      .set({ archived_at: archived ? stamp.updated_at : null, ...stamp })
      .where(eq(categories.id, id))
      .returning()
      .get();
  },

  remove(ctx: RepoContext, id: string): void {
    if (!this.get(ctx, id)) throw new RepoError('NOT_FOUND', 'Esa categoría no existe');
    ctx.db.update(categories).set(deleteStamp(ctx)).where(eq(categories.id, id)).run();
  },
};
