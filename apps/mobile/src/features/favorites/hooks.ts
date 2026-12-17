import { useMemo } from 'react';
import { useLocalQuery, useLocalWrite } from '@/features/data/useLocalData';
import { quickTemplatesRepo, transactionsRepo, type NewQuickTemplate, type QuickTemplatePatch } from '@/repos';
import { notifyNow } from '@/features/smart/hooks';
import { roundupLinks } from '@/features/smart/roundupLinks';
import { afterExpense, type RoundupProposal } from '@/features/smart/service';
import type { MovementKind } from '@/features/transactions/service';
import { favoritesList, registerFavorite } from './service';

/**
 * Atajos favoritos (HU-40): the list in the user's order and its actions.
 * With `type`, only the favorites of that kind (the quick-add sheet in Ingreso shows no
 * expense favorites).
 */
export function useFavorites(type?: MovementKind) {
  const favorites = useLocalQuery((ctx) => favoritesList(ctx).filter((f) => !type || f.type === type), [type]);
  const write = useLocalWrite();
  return useMemo(
    () => ({
      favorites,
      /**
       * Registers the movement now, with what follows an expense like any other (budget alert,
       * round-up). Returns the toast text, the id for "Deshacer" and the round-up to offer.
       */
      register: (id: string): { id: string; message: string; roundup: RoundupProposal | null } => {
        const { transaction, message, after } = write((ctx) => {
          const saved = registerFavorite(ctx, id);
          return { ...saved, after: afterExpense(ctx, saved.transaction, new Date()) };
        });
        if (after.budgetNotice) notifyNow(after.budgetNotice);
        if (after.roundupSent) roundupLinks.link(transaction.id, after.roundupSent.id);
        const text = after.roundupSentText ? `${message} · ${after.roundupSentText}` : message;
        return { id: transaction.id, message: text, roundup: after.roundup };
      },
      /** Also undoes the round-up sent with that movement. */
      undo: (movementId: string) => {
        const roundupId = roundupLinks.take(movementId);
        write((ctx) => {
          transactionsRepo.remove(ctx, movementId);
          if (roundupId && transactionsRepo.get(ctx, roundupId)) transactionsRepo.remove(ctx, roundupId);
        });
      },
      create: (input: NewQuickTemplate) => write((ctx) => quickTemplatesRepo.create(ctx, input)),
      update: (id: string, patch: QuickTemplatePatch) => write((ctx) => quickTemplatesRepo.update(ctx, id, patch)),
      /** The new order after dragging; the first two go to the icon's quick actions. */
      reorder: (ids: readonly string[]) => write((ctx) => quickTemplatesRepo.reorder(ctx, ids)),
      remove: (id: string) => write((ctx) => quickTemplatesRepo.remove(ctx, id)),
    }),
    [favorites, write],
  );
}
