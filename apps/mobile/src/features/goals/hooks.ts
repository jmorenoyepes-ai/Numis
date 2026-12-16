import { useEffect, useMemo } from 'react';
import { useLocalData, useLocalQuery, useLocalWrite, useRepoContext } from '@/features/data/useLocalData';
import { deviceNotifier, requestNotificationPermission } from '@/lib/notifications';
import { goalsRepo, type GoalMoneyInput, type GoalPatch, type NewGoal } from '@/repos';
import { profilesRepo } from '@/repos/profiles';
import { applyGoalNotices, goalNoticesEnabled, noticesKey, planGoalNotices } from './reminders';
import { depositToGoal, goalDetail, goalsOverview, withdrawFromGoal } from './service';

/*
 * Hooks for the goal screens (HU-32..35). Reads return `undefined` while the database opens.
 * Writes are synchronous, work without internet and throw `RepoError` (show `.message`):
 * NOT_ENOUGH_MONEY when withdrawing more than the goal has, GOAL_HAS_MONEY when archiving
 * or deleting a goal that still has money (RF-GOAL-07).
 */

/** Goals list: expired first, then active, reached and (optionally) archived. */
export function useGoals({ includeArchived = false } = {}) {
  return useLocalQuery((ctx) => goalsOverview(ctx, new Date(), { includeArchived }), [includeArchived]);
}

/** One goal with its plan or scenarios and its deposits/withdrawals. `null` if it doesn't exist. */
export function useGoal(id: string | undefined) {
  return useLocalQuery((ctx) => (id ? goalDetail(ctx, id, new Date()) : null), [id]);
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

let lastAppliedKey: string | null = null;

/**
 * Keeps the goal notices scheduled on the phone up to date. Mount it once, next to
 * `startSync` in the root layout: it runs again after every local write or sync.
 */
export function useGoalNotifications() {
  const ctx = useRepoContext();
  const version = useLocalData((s) => s.version);
  useEffect(() => {
    if (!ctx) return;
    const enabled = goalNoticesEnabled(profilesRepo.get(ctx.db, ctx.userId)?.prefs);
    const notices = enabled ? planGoalNotices(goalsOverview(ctx, new Date()).goals, new Date()) : [];
    const key = noticesKey(notices);
    if (key === lastAppliedKey) return;
    void applyGoalNotices(deviceNotifier, notices)
      .then((applied) => {
        if (applied) lastAppliedKey = key;
      })
      .catch(() => undefined); // notices are a nice-to-have: never break the app for them
  }, [ctx, version]);
}
