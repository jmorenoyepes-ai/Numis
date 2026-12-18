import { parseReminderTime } from '@numis/shared';

/*
 * Local notifications (RF-NOTIF-01, 03, 06). They are scheduled on the phone, so they arrive
 * without internet. Each kind has its own id prefix and is replaced as a whole when its plan
 * changes, without touching the others.
 */

export interface PlannedNotice {
  id: string;
  at: Date;
  title: string;
  body: string;
  /** Deep link opened when the notice is tapped (e.g. pocket mode). */
  url?: string;
}

/** What the phone must offer (the real one is `src/lib/notifications.ts`; tests use a fake). */
export interface Notifier {
  /** True if the user allowed notifications. Never asks. */
  allowed(): Promise<boolean>;
  /** Ids of the scheduled notifications that start with `prefix`. */
  scheduledIds(prefix: string): Promise<string[]>;
  cancel(id: string): Promise<void>;
  schedule(notice: PlannedNotice): Promise<void>;
}

/** Each kind of notice can be turned off on its own (RF-NOTIF-06): `prefs.notifications.<kind> = false`. */
/** 'email': emails from the server on incomes and recurring items (HU-91); the server reads it from prefs. */
export type NoticeKind = 'goals' | 'daily_reminder' | 'budgets' | 'ant_weekly' | 'email';

/** On by default; off only when the user turned it off. */
export function noticeEnabled(prefs: Record<string, unknown> | undefined, kind: NoticeKind): boolean {
  const notifications = prefs?.notifications;
  if (typeof notifications !== 'object' || notifications === null) return true;
  return (notifications as Record<string, unknown>)[kind] !== false;
}

/**
 * Minutes after midnight of the daily reminder, or null when it is off. It only works once
 * the user picked a time (`prefs.reminder_time`, "HH:MM") and didn't turn it off.
 */
export function dailyReminderMinutes(prefs: Record<string, unknown> | undefined): number | null {
  if (!noticeEnabled(prefs, 'daily_reminder')) return null;
  return parseReminderTime(prefs?.reminder_time);
}

/** Same plan → same key, so nothing is rescheduled after writes that don't change it. */
export const noticesKey = (notices: readonly PlannedNotice[]) =>
  notices.map((n) => `${n.id}@${n.at.getTime()}|${n.title}|${n.body}|${n.url ?? ''}`).join('\n');

/**
 * Replaces the scheduled notices whose id starts with `prefix`. Does nothing if the user
 * didn't allow notifications (asking is the screen's job, at a moment that makes sense).
 */
export async function applyNotices(notifier: Notifier, prefix: string, notices: readonly PlannedNotice[]): Promise<boolean> {
  if (!(await notifier.allowed())) return false;
  for (const id of await notifier.scheduledIds(prefix)) await notifier.cancel(id);
  for (const notice of notices) await notifier.schedule(notice);
  return true;
}
