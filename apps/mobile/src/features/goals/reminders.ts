import { formatCOP, goalReminders } from '@numis/shared';
import {
  applyNotices,
  noticeEnabled,
  type Notifier,
  type PlannedNotice,
} from '@/features/notifications/notices';
import type { GoalView } from './service';

/* Goal notices (RF-NOTIF-03, HU-34): "le queda una semana" and "se venció". */

/** Every goal notice id starts with this. */
export const GOAL_NOTICE_PREFIX = 'numis-goal:';
/** "¡Cumpliste tu meta!" notices, shown once (never replaced by the plan above). */
export const GOAL_DONE_PREFIX = 'numis-goal-done:';

export { noticesKey, type Notifier, type PlannedNotice } from '@/features/notifications/notices';

/** `prefs.notifications.goals === false` turns goal notices off (RF-NOTIF-06). On by default. */
export const goalNoticesEnabled = (prefs: Record<string, unknown> | undefined) =>
  noticeEnabled(prefs, 'goals');

/** The notices the goals need from `now` on. */
export function planGoalNotices(goals: readonly GoalView[], now: Date): PlannedNotice[] {
  return goals.flatMap((goal) =>
    goalReminders(
      {
        targetAmount: goal.target_amount,
        saved: goal.saved,
        deadline: goal.deadline,
        archivedAt: goal.archived_at,
      },
      now,
    ).map((r) =>
      r.kind === 'due-soon'
        ? {
            id: `${GOAL_NOTICE_PREFIX}${goal.id}:due-soon`,
            at: r.at,
            title: `A ${goal.name} le queda una semana`,
            body: `Te faltan ${formatCOP(goal.remaining)} para completarla.`,
          }
        : {
            id: `${GOAL_NOTICE_PREFIX}${goal.id}:expired`,
            at: r.at,
            title: `Se venció el plazo de ${goal.name}`,
            body: 'Puedes extender el plazo o ajustar el monto.',
          },
    ),
  );
}

/**
 * "¡Cumpliste tu meta!" (RF-NOTIF-03, HU-35): the completed goals that weren't announced yet.
 * `celebrated` is what this phone already announced, or null the first time: then the goals
 * already completed are only recorded, so installing or signing in doesn't fire old notices.
 * A goal that stops being completed (a withdrawal) leaves the list and can be announced again.
 */
export function goalsToCelebrate(
  goals: readonly GoalView[],
  celebrated: readonly string[] | null,
  now: Date,
): { notices: PlannedNotice[]; celebrated: string[] } {
  const completed = goals.filter((g) => g.status === 'completed');
  const ids = completed.map((g) => g.id);
  if (celebrated === null) return { notices: [], celebrated: ids };
  const known = new Set(celebrated);
  const notices = completed
    .filter((g) => !known.has(g.id))
    .map((g) => ({
      // Own prefix: the planned goal notices are replaced as a whole and must not cancel this one.
      id: `${GOAL_DONE_PREFIX}${g.id}:${now.getTime()}`,
      at: new Date(now.getTime() + 1_000),
      title: `¡Cumpliste tu meta ${g.name}! 🎉`,
      body: `Juntaste ${formatCOP(g.target_amount)}. Tú decides si retiras la plata o la dejas ahí.`,
      url: `/(app)/meta/${g.id}`,
    }));
  return { notices, celebrated: ids };
}

/** Replaces the scheduled goal notices with `notices`. */
export const applyGoalNotices = (notifier: Notifier, notices: readonly PlannedNotice[]) =>
  applyNotices(notifier, GOAL_NOTICE_PREFIX, notices);
