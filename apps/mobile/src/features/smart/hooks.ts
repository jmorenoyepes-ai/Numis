import { formatCOP, type BudgetPeriod, type RoundupPrefs } from '@numis/shared';
import { useEffect, useMemo } from 'react';
import { AppState } from 'react-native';
import { useLocalData, useLocalQuery, useLocalWrite, useRepoContext } from '@/features/data/useLocalData';
import { deviceNotifier, requestNotificationPermission } from '@/lib/notifications';
import { budgetsRepo, recurringRepo, type NewRecurringRule, type RecurringRulePatch } from '@/repos';
import { profilesRepo } from '@/repos/profiles';
import { roundupLinks } from './roundupLinks';
import {
  antWeek,
  availableTodayFor,
  budgetsOverview,
  recurringList,
  roundupSettings,
  runRecurring,
  sendRoundup,
  type RoundupProposal,
} from './service';

/*
 * Hooks of the Fase 5 screens (HU-50..54). Reads return `undefined` while the database
 * opens. Writes work without internet and throw `RepoError` (show `.message`).
 */

/** Presupuestos with progress (HU-50): the closest to its limit first. `level` = ok · warning (≥ 80 %) · over. */
export function useBudgets() {
  return useLocalQuery((ctx) => budgetsOverview(ctx, new Date()), []);
}

export function useBudgetActions() {
  const write = useLocalWrite();
  return useMemo(
    () => ({
      /** Creates or edits the budget of an expense category. Asks for notification permission (RF-NOTIF-02). */
      set: (categoryId: string, period: BudgetPeriod, amount: number) => {
        const budget = write((ctx) => budgetsRepo.set(ctx, { category_id: categoryId, period, amount }));
        void requestNotificationPermission();
        return budget;
      },
      remove: (categoryId: string) => write((ctx) => budgetsRepo.remove(ctx, categoryId)),
    }),
    [write],
  );
}

/** Gastos hormiga of this week (HU-51) with the text for Inicio; `text` is null when there are none. */
export function useAntExpenses() {
  return useLocalQuery((ctx) => antWeek(ctx, new Date()), []);
}

/** "Disponible hoy $ 23.400" / "Hoy ya te pasaste $ X" for Inicio (HU-52). */
export function useAvailableToday() {
  return useLocalQuery((ctx) => availableTodayFor(ctx, new Date()), []);
}

/** Ajustes of Fase 5, synced between phones: ant threshold and round-up (mode, step, goal). */
export function useSmartPrefs() {
  const settings = useLocalQuery(
    (ctx) => ({ antThreshold: antWeek(ctx, new Date()).threshold, roundup: roundupSettings(ctx) }),
    [],
  );
  const write = useLocalWrite();
  return useMemo(
    () => ({
      ...settings,
      ready: settings !== undefined,
      setAntThreshold: (amount: number) => write((ctx) => profilesRepo.updatePrefs(ctx.db, ctx.userId, { ant_threshold: amount })),
      /** `mode: 'off'` turns it off; `ask` and `auto` need a goal. */
      setRoundup: (roundup: RoundupPrefs) =>
        write((ctx) =>
          profilesRepo.updatePrefs(ctx.db, ctx.userId, {
            roundup: { mode: roundup.goalId ? roundup.mode : 'off', step: roundup.step, goal_id: roundup.goalId },
          }),
        ),
    }),
    [settings, write],
  );
}

/**
 * "Sí, mándalo" of the round-up proposal shown after an expense (mode `ask`, HU-53).
 * Pass the expense id so its "Deshacer" also removes the round-up.
 */
export function useRoundup() {
  const write = useLocalWrite();
  return useMemo(
    () => ({
      send: (proposal: RoundupProposal, expenseId?: string) => {
        const sent = write((ctx) => sendRoundup(ctx, proposal));
        if (expenseId) roundupLinks.link(expenseId, sent.id);
        return `Listo: ${formatCOP(proposal.amount)} a ${proposal.goalName}`;
      },
    }),
    [write],
  );
}

/** Recurrentes (HU-54) with their next date. */
export function useRecurring() {
  return useLocalQuery((ctx) => recurringList(ctx, new Date()), []);
}

export function useRecurringActions() {
  const write = useLocalWrite();
  return useMemo(
    () => ({
      /** Creates the rule and generates right away what is already due. */
      create: (input: NewRecurringRule) =>
        write((ctx) => {
          const rule = recurringRepo.create(ctx, input);
          runRecurring(ctx, new Date());
          return rule;
        }),
      /** Changes apply from the next date on; past movements keep their amount. */
      update: (id: string, patch: RecurringRulePatch) => write((ctx) => recurringRepo.update(ctx, id, patch)),
      pause: (id: string) => write((ctx) => recurringRepo.pause(ctx, id)),
      /** Resumes from the next date: what fell during the pause is not created. */
      resume: (id: string) => write((ctx) => recurringRepo.resume(ctx, id)),
      remove: (id: string) => write((ctx) => recurringRepo.remove(ctx, id)),
    }),
    [write],
  );
}

/** Recurrentes "por confirmar" (RF-SMART-06), oldest first. */
export function usePendingConfirmations() {
  const pending = useLocalQuery((ctx) => recurringRepo.pending(ctx), []);
  const write = useLocalWrite();
  return useMemo(
    () => ({
      items: pending,
      /** "Sí, ya lo pagué"; pass `amount` if it was different this time. */
      confirm: (id: string, amount?: number) => write((ctx) => recurringRepo.confirm(ctx, id, amount)),
      /** "Esta vez no". */
      dismiss: (id: string) => write((ctx) => recurringRepo.dismiss(ctx, id)),
    }),
    [pending, write],
  );
}

/**
 * Generates the recurring movements that are due (RF-SMART-05). Mount it once in the root
 * layout: it runs when the data opens, after every sync and when the app comes back to the front.
 */
export function useRecurringRunner() {
  const ctx = useRepoContext();
  const version = useLocalData((s) => s.version);

  useEffect(() => {
    if (!ctx) return;
    const run = () => {
      try {
        const { created, pending } = runRecurring(ctx, new Date());
        if (created + pending > 0) useLocalData.getState().changed();
      } catch {
        // Never break the app for this: it runs again on the next change.
      }
    };
    run();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') run();
    });
    return () => sub.remove();
  }, [ctx, version]);
}

/** Shows a notice now if the user allowed notifications (budget alerts, RF-NOTIF-02). */
export function notifyNow(notice: Parameters<typeof deviceNotifier.schedule>[0]) {
  void deviceNotifier
    .allowed()
    .then((ok) => (ok ? deviceNotifier.schedule(notice) : undefined))
    .catch(() => undefined);
}
