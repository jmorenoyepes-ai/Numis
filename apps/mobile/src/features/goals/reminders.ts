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

/** Replaces the scheduled goal notices with `notices`. */
export const applyGoalNotices = (notifier: Notifier, notices: readonly PlannedNotice[]) =>
  applyNotices(notifier, GOAL_NOTICE_PREFIX, notices);
