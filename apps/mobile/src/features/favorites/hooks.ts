import { useMemo } from 'react';
import { useLocalQuery, useLocalWrite } from '@/features/data/useLocalData';
import { quickTemplatesRepo, transactionsRepo, type NewQuickTemplate, type QuickTemplatePatch } from '@/repos';
import { favoritesList, registerFavorite } from './service';

/** Atajos favoritos (HU-40): the list in the user's order and its actions. */
export function useFavorites() {
  const favorites = useLocalQuery((ctx) => favoritesList(ctx), []);
  const write = useLocalWrite();
  return useMemo(
    () => ({
      favorites,
      /** Registers the movement now. Returns the toast text and the id for "Deshacer". */
      register: (id: string) => {
        const { transaction, message } = write((ctx) => registerFavorite(ctx, id));
        return { id: transaction.id, message };
      },
      undo: (movementId: string) => write((ctx) => transactionsRepo.remove(ctx, movementId)),
      create: (input: NewQuickTemplate) => write((ctx) => quickTemplatesRepo.create(ctx, input)),
      update: (id: string, patch: QuickTemplatePatch) => write((ctx) => quickTemplatesRepo.update(ctx, id, patch)),
      /** The new order after dragging; the first two go to the icon's quick actions. */
      reorder: (ids: readonly string[]) => write((ctx) => quickTemplatesRepo.reorder(ctx, ids)),
      remove: (id: string) => write((ctx) => quickTemplatesRepo.remove(ctx, id)),
    }),
    [favorites, write],
  );
}
