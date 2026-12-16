import { addDays, startOfDay, toCalendarDate } from '../dates';

/*
 * Daily habit (HU-44): streaks (RF-NOTIF-05) and the daily reminder (RF-NOTIF-01).
 * A day "counts" when the user registered something that day (local time).
 */

/**
 * Days in a row registering, ending today, or yesterday if nothing was registered yet
 * today: the streak isn't lost until the day ends. `days` are local "YYYY-MM-DD".
 */
export function streakDays(days: Iterable<string>, today: Date): number {
  const set = new Set(days);
  let cursor = startOfDay(today);
  if (!set.has(toCalendarDate(cursor))) cursor = addDays(cursor, -1);
  let streak = 0;
  while (set.has(toCalendarDate(cursor))) {
    streak++;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

/** "HH:MM" (24 h) → minutes after midnight, or null if it isn't a valid time. */
export function parseReminderTime(value: unknown): number | null {
  if (typeof value !== 'string') return null;
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

/** How many days ahead the reminder is scheduled; it is planned again each time the app opens or data changes. */
export const REMINDER_DAYS_AHEAD = 14;

/**
 * When to show "¿Ya anotaste lo de hoy?" from `now` on (RF-NOTIF-01): every day at
 * `minutes`, except today if the user already registered something or the time passed.
 */
export function dailyReminderTimes(
  minutes: number,
  now: Date,
  registeredToday: boolean,
  days = REMINDER_DAYS_AHEAD,
): Date[] {
  const today = startOfDay(now);
  const result: Date[] = [];
  for (let d = 0; d < days; d++) {
    const day = addDays(today, d);
    const at = new Date(day.getFullYear(), day.getMonth(), day.getDate(), Math.floor(minutes / 60), minutes % 60);
    if (d === 0 && (registeredToday || at.getTime() <= now.getTime())) continue;
    result.push(at);
  }
  return result;
}

/** Local calendar day of an ISO instant. */
export const localDay = (iso: string): string => toCalendarDate(new Date(iso));

