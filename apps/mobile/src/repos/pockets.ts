import { pocketSchema, type Pocket } from '@numis/shared';
import { and, asc, eq, isNull, or } from 'drizzle-orm';
import { pockets, recurringRules, transactions } from '@/db/schema';
import { deleteStamp, editStamp, newRowStamp, RepoError, sameName, type RepoContext } from './base';

export type PocketRow = typeof pockets.$inferSelect;
export type NewPocket = Pick<Pocket, 'name' | 'kind' | 'icon' | 'color'> &
  Partial<Pick<Pocket, 'initial_balance' | 'include_in_total' | 'sort_order'>>;
export type PocketPatch = Partial<NewPocket>;

const mine = (ctx: RepoContext) => and(eq(pockets.user_id, ctx.userId), isNull(pockets.deleted_at));

/** Bolsillos (HU-05). Names don't repeat; the server doesn't enforce it (docs/05 › nota). */
export const pocketsRepo = {
  /** Active pockets in the user's order. `includeArchived` also returns archived ones. */
  list(ctx: RepoContext, { includeArchived = false } = {}): PocketRow[] {
    return ctx.db
      .select()
      .from(pockets)
      .where(includeArchived ? mine(ctx) : and(mine(ctx), isNull(pockets.archived_at)))
      .orderBy(asc(pockets.sort_order), asc(pockets.created_at))
      .all();
  },

  get(ctx: RepoContext, id: string): PocketRow | undefined {
    return ctx.db.select().from(pockets).where(and(mine(ctx), eq(pockets.id, id))).get();
  },

  /** True if another pocket already uses this name (to warn before saving). */
  nameTaken(ctx: RepoContext, name: string, exceptId?: string): boolean {
    return this.list(ctx, { includeArchived: true }).some((p) => p.id !== exceptId && sameName(p.name, name));
  },

  create(ctx: RepoContext, input: NewPocket): PocketRow {
    const row = {
      ...newRowStamp(ctx),
      initial_balance: 0,
      include_in_total: true,
      sort_order: this.list(ctx, { includeArchived: true }).length,
      archived_at: null,
      ...input,
    };
    pocketSchema.parse(row);
    if (this.nameTaken(ctx, row.name)) throw new RepoError('DUPLICATE_NAME', `Ya tienes un bolsillo llamado ${row.name}`);
    return ctx.db.insert(pockets).values(row).returning().get();
  },

  update(ctx: RepoContext, id: string, patch: PocketPatch): PocketRow {
    const current = this.get(ctx, id);
    if (!current) throw new RepoError('NOT_FOUND', 'Ese bolsillo no existe');
    pocketSchema.parse({ ...current, ...patch });
    if (patch.name !== undefined && this.nameTaken(ctx, patch.name, id)) {
      throw new RepoError('DUPLICATE_NAME', `Ya tienes un bolsillo llamado ${patch.name}`);
    }
    return ctx.db.update(pockets).set({ ...patch, ...editStamp(ctx) }).where(eq(pockets.id, id)).returning().get();
  },

  /** Hides the pocket from lists and pickers; its movements and balance stay. */
  archive(ctx: RepoContext, id: string, archived = true): PocketRow {
    if (!this.get(ctx, id)) throw new RepoError('NOT_FOUND', 'Ese bolsillo no existe');
    const stamp = editStamp(ctx);
    return ctx.db
      .update(pockets)
      .set({ archived_at: archived ? stamp.updated_at : null, ...stamp })
      .where(eq(pockets.id, id))
      .returning()
      .get();
  },

  /**
   * Whether the pocket has a starting balance, movements or recurring rules: then it can only
   * be archived (deleting it would change the total).
   */
  inUse(ctx: RepoContext, id: string): boolean {
    if ((this.get(ctx, id)?.initial_balance ?? 0) !== 0) return true;
    const movement = ctx.db
      .select({ id: transactions.id })
      .from(transactions)
      .where(
        and(
          eq(transactions.user_id, ctx.userId),
          isNull(transactions.deleted_at),
          or(eq(transactions.pocket_id, id), eq(transactions.to_pocket_id, id)),
        ),
      )
      .limit(1)
      .get();
    if (movement) return true;
    const rule = ctx.db
      .select({ id: recurringRules.id })
      .from(recurringRules)
      .where(and(eq(recurringRules.user_id, ctx.userId), isNull(recurringRules.deleted_at), eq(recurringRules.pocket_id, id)))
      .limit(1)
      .get();
    return Boolean(rule);
  },

  /**
   * Deletes a pocket that was never used (RF-POCKET-08). One with movements or recurring
   * rules is archived instead, so past balances and reports stay right.
   */
  remove(ctx: RepoContext, id: string): void {
    if (!this.get(ctx, id)) throw new RepoError('NOT_FOUND', 'Ese bolsillo no existe');
    if (this.inUse(ctx, id)) {
      throw new RepoError('POCKET_HAS_MOVEMENTS', 'Este bolsillo tiene saldo o movimientos. Archívalo para guardar tu historia');
    }
    ctx.db.update(pockets).set(deleteStamp(ctx)).where(eq(pockets.id, id)).run();
  },
};
