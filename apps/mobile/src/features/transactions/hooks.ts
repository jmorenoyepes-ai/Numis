import { useCallback, useMemo } from 'react';
import { useLocalData, useLocalQuery, useLocalWrite, useRepoContext } from '@/features/data/useLocalData';
import {
  categoriesRepo,
  pocketsRepo,
  setupRepo,
  SUGGESTED_CATEGORIES,
  transactionsRepo,
  type CategoryRow,
  type NewCategory,
  type NewPocket,
  type SetupInput,
  type TransactionFilters,
  type TransactionPatch,
  type TransactionRow,
} from '@/repos';
import { notifyNow } from '@/features/smart/hooks';
import { afterExpense, type RoundupProposal } from '@/features/smart/service';
import { roundupLinks } from '@/features/smart/roundupLinks';
import {
  homeSummary,
  movementsByDay,
  pocketsWithBalance,
  quickAddDefaults,
  removeMovement,
  saveQuickAdd,
  saveTransfer,
  voiceDraft,
  type MovementKind,
  type QuickAddInput,
  type VoiceDraft,
} from './service';

/*
 * Hooks for the Phase 1 screens. Reads return `undefined` while the database opens.
 * Writes are synchronous, work without internet and throw `RepoError` (show `.message`)
 * or a ZodError for invalid data. Every write refreshes every screen.
 */

/** The undo of the "Listo · Deshacer" toast: valid for 5 s (RF-FAST-05, RF-TX-06). */
export const UNDO_WINDOW_MS = 5_000;

/** Quick add (HU-10, HU-11). */
export function useQuickAdd(type: MovementKind) {
  const defaults = useLocalQuery((ctx) => quickAddDefaults(ctx, type), [type]);
  const write = useLocalWrite();
  return useMemo(
    () => ({
      ...defaults,
      ready: defaults !== undefined,
      /**
       * Saves and returns the toast text ("Listo: −$ 3.200 en Transporte") and the id to undo.
       * After an expense (Fase 5): a budget alert goes out as a notification, and `roundup`
       * brings the round-up proposal to offer in the toast (show it with useRoundup().send).
       */
      save: (input: Omit<QuickAddInput, 'type'>): { id: string; message: string; roundup: RoundupProposal | null } => {
        const { transaction, message, after } = write((ctx) => {
          const saved = saveQuickAdd(ctx, { ...input, type });
          return { ...saved, after: afterExpense(ctx, saved.transaction, new Date()) };
        });
        if (after.budgetNotice) notifyNow(after.budgetNotice);
        if (after.roundupSent) roundupLinks.link(transaction.id, after.roundupSent.id);
        // Mode auto: say it in the same toast ("Listo: −$ 3.200 en Transporte · $ 800 a Viaje").
        const text = after.roundupSentText ? `${message} · ${after.roundupSentText}` : message;
        return { id: transaction.id, message: text, roundup: after.roundup };
      },
      /** Also undoes the automatic round-up of that expense. */
      undo: (id: string) => {
        const roundupId = roundupLinks.take(id);
        write((ctx) => {
          transactionsRepo.remove(ctx, id);
          if (roundupId && transactionsRepo.get(ctx, roundupId)) transactionsRepo.remove(ctx, roundupId);
        });
      },
    }),
    [defaults, write, type],
  );
}

/** Movements list grouped by day with search and filters (HU-12). */
export function useMovements(filters: TransactionFilters = {}) {
  const key = JSON.stringify(filters);
  return useLocalQuery((ctx) => movementsByDay(ctx, filters), [key]);
}

/** One movement for the edit sheet. */
export function useMovement(id: string | undefined) {
  return useLocalQuery((ctx) => (id ? (transactionsRepo.get(ctx, id) ?? null) : null), [id]);
}

/** Edit and delete with undo (HU-13). */
export function useMovementActions() {
  const write = useLocalWrite();
  return useMemo(
    () => ({
      update: (id: string, patch: TransactionPatch): TransactionRow => write((ctx) => transactionsRepo.update(ctx, id, patch)),
      /** Deletes now; call the returned `undo` within UNDO_WINDOW_MS if the user taps "Deshacer". */
      remove: (id: string) => {
        const { undo } = write((ctx) => removeMovement(ctx, id));
        return {
          undo: () => {
            undo();
            useLocalData.getState().changed();
          },
        };
      },
    }),
    [write],
  );
}

/** Home: total, pockets with balance, last 5 movements, month totals (HU-16). */
export function useHome() {
  return useLocalQuery((ctx) => homeSummary(ctx), []);
}

/** Pockets with balance and their actions (HU-14, RF-POCKET-01, RF-POCKET-05). */
export function usePockets({ includeArchived = false } = {}) {
  const ctx = useRepoContext();
  const pockets = useLocalQuery((ctx) => pocketsWithBalance(ctx, { includeArchived }), [includeArchived]);
  const write = useLocalWrite();
  return useMemo(
    () => ({
      pockets,
      create: (input: NewPocket) => write((ctx) => pocketsRepo.create(ctx, input)),
      update: (id: string, patch: Partial<NewPocket>) => write((ctx) => pocketsRepo.update(ctx, id, patch)),
      archive: (id: string, archived = true) => write((ctx) => pocketsRepo.archive(ctx, id, archived)),
      /**
       * Deletes a pocket that was never used (RF-POCKET-08). Ask `canDelete` first: when it is
       * false offer "Archivar" instead (remove would throw POCKET_HAS_MOVEMENTS).
       */
      remove: (id: string) => write((ctx) => pocketsRepo.remove(ctx, id)),
      canDelete: (id: string) => (ctx ? !pocketsRepo.inUse(ctx, id) : false),
      /** Moves money between pockets; it is not income nor expense. Returns the toast text. */
      transfer: (input: { fromPocketId: string; toPocketId: string; amount: number; note?: string | null }) => {
        const { transaction, message } = write((ctx) => saveTransfer(ctx, input));
        return { id: transaction.id, message };
      },
      /** To warn "Ya tienes un bolsillo llamado Nequi" while typing. */
      nameTaken: (name: string, exceptId?: string) => (ctx ? pocketsRepo.nameTaken(ctx, name, exceptId) : false),
    }),
    [pockets, write, ctx],
  );
}

/** Categories of one kind and their actions (HU-15, RF-CAT-01, 03, 04). */
export function useCategories(kind: MovementKind, { includeArchived = false } = {}) {
  const categories = useLocalQuery((ctx): CategoryRow[] => categoriesRepo.list(ctx, { kind, includeArchived }), [
    kind,
    includeArchived,
  ]);
  const write = useLocalWrite();
  return useMemo(
    () => ({
      categories,
      create: (input: Omit<NewCategory, 'kind'>) => write((ctx) => categoriesRepo.create(ctx, { ...input, kind })),
      update: (id: string, patch: Partial<Omit<NewCategory, 'kind'>>) => write((ctx) => categoriesRepo.update(ctx, id, patch)),
      /** Archiving keeps the past movements (RF-CAT-03). */
      archive: (id: string, archived = true) => write((ctx) => categoriesRepo.archive(ctx, id, archived)),
    }),
    [categories, write, kind],
  );
}

/** Onboarding: suggested categories and initial cash (HU-05, HU-06). */
export function useOnboarding() {
  const needsSetup = useLocalQuery((ctx) => setupRepo.needsSetup(ctx), []);
  const write = useLocalWrite();
  return useMemo(
    () => ({
      needsSetup,
      suggested: SUGGESTED_CATEGORIES,
      finish: (input: SetupInput) => write((ctx) => setupRepo.finish(ctx, input)),
    }),
    [needsSetup, write],
  );
}

/**
 * "Registro por voz" (HU-80): turns what was heard into a draft for the quick-add sheet.
 * The text can come from the keyboard's dictation (works in Expo Go) or, in the APK, from a
 * speech-recognition module. Returns null while the database opens. Saves nothing.
 */
export function useVoiceDraft(): (text: string) => VoiceDraft | null {
  const ctx = useRepoContext();
  return useCallback((text: string) => (ctx && text.trim() ? voiceDraft(ctx, text) : null), [ctx]);
}
