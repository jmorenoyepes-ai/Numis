import { useMemo } from 'react';
import { useLocalQuery, useLocalWrite } from '@/features/data/useLocalData';
import { requestNotificationPermission } from '@/lib/notifications';
import { goalsRepo, type GoalMoneyInput, type GoalPatch, type NewGoal } from '@/repos';
import { depositToGoal, goalDetail, goalsOverview, withdrawFromGoal } from './service';

/*
 * Hooks for the goal screens (HU-32..35). Reads return `undefined` while the database opens.
 * Writes are synchronous, work without internet and throw `RepoError` (show `.message`):
 * NOT_ENOUGH_MONEY when the pocket (deposit) or the goal (withdraw) has less, GOAL_EXCEEDED
 * when a deposit passes the target (RF-GOAL-08), GOAL_HAS_MONEY when archiving or deleting a
 * goal that still has money (RF-GOAL-07).
 */

/** Goals list: expired first, then active, reached and (optionally) archived. */
export function useGoals({ includeArchived = false } = {}) {
  return useLocalQuery((ctx) => goalsOverview(ctx, new Date(), { includeArchived }), [includeArchived]);
}

/** One goal with its plan or scenarios and its deposits/withdrawals. `null` if it doesn't exist. */
export function useGoal(id: string | undefined) {
  return useLocalQuery((ctx) => (id ? goalDetail(ctx, id, new Date()) : null), [id]);
}

/**
 * How much can go into the goal from that pocket (RF-GOAL-08): `pocket` = what the pocket has,
 * `goal` = what the goal lacks, `max` = the smaller. Use it to warn before "Aportar" and to cap
 * the amount ("Máximo $ 5.000").
 */
export function useGoalRoom(goalId: string | undefined, pocketId: string | undefined) {
  return useLocalQuery((ctx) => (goalId && pocketId ? goalsRepo.room(ctx, goalId, pocketId) : null), [goalId, pocketId]);
}

export function useGoalActions() {
  const write = useLocalWrite();
  return useMemo(
    () => ({
      /** Creates the goal. If it has a deadline, asks for notification permission (RF-NOTIF-03). */
      create: (input: NewGoal) => {
        const goal = write((ctx) => goalsRepo.create(ctx, input));
        if (goal.deadline !== null) void requestNotificationPermission();
        return goal;
      },
      /** "Extender plazo" and "Ajustar monto" of an expired goal are updates of deadline / target_amount. */
      update: (id: string, patch: GoalPatch) => write((ctx) => goalsRepo.update(ctx, id, patch)),
      /** Returns the toast text; `completed: true` → show the celebration (HU-35). */
      deposit: (input: GoalMoneyInput) => {
        const { transaction, completed, message } = write((ctx) => depositToGoal(ctx, input));
        return { id: transaction.id, completed, message };
      },
      withdraw: (input: GoalMoneyInput) => {
        const { transaction, message } = write((ctx) => withdrawFromGoal(ctx, input));
        return { id: transaction.id, message };
      },
      archive: (id: string, archived = true) => write((ctx) => goalsRepo.archive(ctx, id, archived)),
      remove: (id: string) => write((ctx) => goalsRepo.remove(ctx, id)),
    }),
    [write],
  );
}

