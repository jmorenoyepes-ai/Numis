import { categoriesRepo, pocketsRepo, quickTemplatesRepo, RepoError, type QuickTemplateRow, type RepoContext } from '@/repos';
import { saveQuickAdd, type QuickAddInput } from '@/features/transactions/service';

/** A favorite with what its chip shows. `usable` is false if its category or pocket was archived or deleted. */
export interface FavoriteView extends QuickTemplateRow {
  category: { name: string; icon: string; color: string } | null;
  pocketName: string | null;
  usable: boolean;
}

export function favoritesList(ctx: RepoContext): FavoriteView[] {
  return quickTemplatesRepo.list(ctx).map((t) => {
    const category = categoriesRepo.get(ctx, t.category_id);
    const pocket = pocketsRepo.get(ctx, t.pocket_id);
    return {
      ...t,
      category: category ? { name: category.name, icon: category.icon, color: category.color } : null,
      pocketName: pocket?.name ?? null,
      usable: !!category && category.archived_at === null && !!pocket && pocket.archived_at === null,
    };
  });
}

/**
 * One tap → the movement is saved (HU-40). The favorite's name goes as the description.
 * Undo it with `transactionsRepo.remove` (the toast's "Deshacer", RF-FAST-05).
 */
export function registerFavorite(ctx: RepoContext, id: string, source: QuickAddInput['source'] = 'quick_template') {
  const favorite = favoritesList(ctx).find((f) => f.id === id);
  if (!favorite) throw new RepoError('NOT_FOUND', 'Ese favorito no existe');
  if (!favorite.usable) {
    throw new RepoError('INVALID_REFERENCE', `${favorite.label} usa una categoría o un bolsillo que ya no está. Edítalo para usarlo`);
  }
  return saveQuickAdd(ctx, {
    type: favorite.type,
    amount: favorite.amount,
    categoryId: favorite.category_id,
    pocketId: favorite.pocket_id,
    note: favorite.label,
    source,
  });
}
