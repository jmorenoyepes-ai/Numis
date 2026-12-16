import { formatCOP, goalReminders } from '@numis/shared';
import type { GoalView } from './service';

/*
 * Goal notices (RF-NOTIF-03, HU-34): "falta una semana" and "se venció". They are local
 * notifications scheduled on the phone, so they arrive without internet. Each time the data
 * changes the plan is computed again and only applied if it changed.
 */

/** Every goal notice id starts with this, so they can be replaced without touching others. */
export const GOAL_NOTICE_PREFIX = 'numis-goal:';

export interface PlannedNotice {
  id: string;
  at: Date;
  title: string;
  body: string;
}

/** What the phone must offer (the real one is in `src/lib/notifications.ts`; tests use a fake). */
export interface Notifier {
  /** True if the user allowed notifications. Never asks. */
  allowed(): Promise<boolean>;
  /** Ids of the scheduled notifications that start with `prefix`. */
  scheduledIds(prefix: string): Promise<string[]>;
  cancel(id: string): Promise<void>;
  schedule(notice: PlannedNotice): Promise<void>;
}

/** `prefs.notifications.goals === false` turns goal notices off (RF-NOTIF-06). On by default. */
export function goalNoticesEnabled(prefs: Record<string, unknown> | undefined): boolean {
  const notifications = prefs?.notifications;
  if (typeof notifications !== 'object' || notifications === null) return true;
  return (notifications as Record<string, unknown>).goals !== false;
}

/** The notices the goals need from `now` on. */
export function planGoalNotices(goals: readonly GoalView[], now: Date): PlannedNotice[] {
  return goals.flatMap((goal) =>
    goalReminders(
      { targetAmount: goal.target_amount, saved: goal.saved, deadline: goal.deadline, archivedAt: goal.archived_at },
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

/** Same plan → same key, so nothing is rescheduled after writes that don't change it. */
export const noticesKey = (notices: readonly PlannedNotice[]) =>
  notices.map((n) => `${n.id}@${n.at.getTime()}|${n.title}|${n.body}`).join('\n');

/**
 * Replaces the scheduled goal notices with `notices`. Does nothing if the user didn't
 * allow notifications (asking is the screen's job, at a moment that makes sense).
 */
export async function applyGoalNotices(notifier: Notifier, notices: readonly PlannedNotice[]): Promise<boolean> {
  if (!(await notifier.allowed())) return false;
  for (const id of await notifier.scheduledIds(GOAL_NOTICE_PREFIX)) await notifier.cancel(id);
  for (const notice of notices) await notifier.schedule(notice);
  return true;
}
