import { addDays, dailyReminderTimes, localDay, startOfDay, streakDays, toCalendarDate } from '@numis/shared';
import { and, eq, gte, isNull, notInArray } from 'drizzle-orm';
import { transactions } from '@/db/schema';
import { dailyReminderMinutes, type PlannedNotice } from '@/features/notifications/notices';
import { nowIsoUtc } from '@/lib/clock';
import type { RepoContext } from '@/repos';

/*
 * Daily habit (HU-44). A day counts when the user registered something that day: by when
 * it was written down (`created_at`), not by the date of the movement. Movements the app
 * creates by itself (recurrentes, redondeo) don't count.
 */

/** Every daily reminder id starts with this. */
export const DAILY_REMINDER_PREFIX = 'numis-reminder:';

/** Where the reminder takes you: pocket mode, so you can write it down without unlocking (docs/08). */
export const DAILY_REMINDER_URL = '/bolsillo/registro?type=expense';

const STREAK_WINDOW_DAYS = 400;

/** Local days ("YYYY-MM-DD") with something registered by the user, in the last ~13 months. */
export function registeredDays(ctx: RepoContext, now: Date): Set<string> {
  const since = nowIsoUtc(addDays(startOfDay(now), -STREAK_WINDOW_DAYS));
  const rows = ctx.db
    .select({ created_at: transactions.created_at })
    .from(transactions)
    .where(
      and(
        eq(transactions.user_id, ctx.userId),
        isNull(transactions.deleted_at),
        gte(transactions.created_at, since),
        notInArray(transactions.source, ['recurring', 'roundup']),
      ),
    )
    .all();
  return new Set(rows.map((r) => localDay(r.created_at)));
}

export interface Habit {
  /** Days in a row registering ("🔥 5 días" in Inicio, RF-NOTIF-05). */
  streak: number;
  registeredToday: boolean;
}

export function habitFor(ctx: RepoContext, now: Date): Habit {
  const days = registeredDays(ctx, now);
  return { streak: streakDays(days, now), registeredToday: days.has(toCalendarDate(now)) };
}

/**
 * "¿Ya anotaste lo de hoy?" for the next days at the chosen time (RF-NOTIF-01). Not today
 * if something was already registered. Empty while there's no time chosen or it is off.
 */
export function planDailyReminder(prefs: Record<string, unknown> | undefined, habit: Habit, now: Date): PlannedNotice[] {
  const minutes = dailyReminderMinutes(prefs);
  if (minutes === null) return [];
  return dailyReminderTimes(minutes, now, habit.registeredToday).map((at) => ({
    id: `${DAILY_REMINDER_PREFIX}${toCalendarDate(at)}`,
    at,
    title: '¿Ya anotaste lo de hoy?',
    body: 'Anótalo en segundos.',
    url: DAILY_REMINDER_URL,
  }));
}
