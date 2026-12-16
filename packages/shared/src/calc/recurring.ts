import { addDays, daysBetween, parseCalendarDate, toCalendarDate } from '../dates';

/*
 * Recurring movements (RF-SMART-05, 06 · docs/05 › Recurrentes sin duplicados).
 * Every date here is a local calendar date "YYYY-MM-DD".
 */

export type RecurringFrequency = 'daily' | 'weekly' | 'biweekly' | 'monthly';

export interface RecurringSchedule {
  frequency: RecurringFrequency;
  /** First occurrence; it sets the weekday or the day of the month. */
  anchorDate: string;
  /** Last day an occurrence may fall on (inclusive), or null. */
  endDate: string | null;
}

/** Safety limit: never generate more than this in one go (≈ 13 years of a daily rule). */
export const MAX_OCCURRENCES = 5_000;

const STEP_DAYS: Record<Exclude<RecurringFrequency, 'monthly'>, number> = { daily: 1, weekly: 7, biweekly: 14 };

/**
 * The n-th occurrence (n = 0 is the anchor). Monthly rules keep the anchor's day and use the
 * last day of shorter months: a rule on the 31st falls on Feb 28 and goes back to the 31st in March.
 */
function nthOccurrence(schedule: RecurringSchedule, n: number): Date {
  const anchor = parseCalendarDate(schedule.anchorDate);
  if (schedule.frequency !== 'monthly') return addDays(anchor, n * STEP_DAYS[schedule.frequency]);
  const year = anchor.getFullYear();
  const month = anchor.getMonth() + n;
  const lastDay = new Date(year, month + 1, 0).getDate();
  return new Date(year, month, Math.min(anchor.getDate(), lastDay));
}

/** Index of the first occurrence that can fall on or after `from`. */
function firstIndexFrom(schedule: RecurringSchedule, from: Date): number {
  const anchor = parseCalendarDate(schedule.anchorDate);
  if (daysBetween(anchor, from) <= 0) return 0;
  if (schedule.frequency !== 'monthly') return Math.ceil(daysBetween(anchor, from) / STEP_DAYS[schedule.frequency]);
  const months = (from.getFullYear() - anchor.getFullYear()) * 12 + (from.getMonth() - anchor.getMonth());
  return Math.max(0, months - 1);
}

/** Occurrence dates between `from` and `to`, both inclusive, in order. */
export function occurrencesBetween(schedule: RecurringSchedule, from: string, to: string): string[] {
  const start = parseCalendarDate(from);
  let end = parseCalendarDate(to);
  if (schedule.endDate !== null) {
    const ruleEnd = parseCalendarDate(schedule.endDate);
    if (daysBetween(ruleEnd, end) > 0) end = ruleEnd;
  }
  const dates: string[] = [];
  for (let n = firstIndexFrom(schedule, start); dates.length < MAX_OCCURRENCES; n++) {
    const date = nthOccurrence(schedule, n);
    if (daysBetween(date, end) < 0) break;
    if (daysBetween(start, date) >= 0) dates.push(toCalendarDate(date));
  }
  return dates;
}

/**
 * Occurrences that should exist by `today` (from the anchor up to today). The caller skips the
 * ones that already exist, so opening the app twice never duplicates anything.
 */
export function dueOccurrences(schedule: RecurringSchedule, today: Date): string[] {
  return occurrencesBetween(schedule, schedule.anchorDate, toCalendarDate(today));
}

/** First occurrence on or after `date`, or null if the rule already ended. */
export function nextOccurrence(schedule: RecurringSchedule, date: Date): string | null {
  const from = toCalendarDate(date);
  for (let n = firstIndexFrom(schedule, date); n < MAX_OCCURRENCES; n++) {
    const candidate = toCalendarDate(nthOccurrence(schedule, n));
    if (candidate < from) continue;
    if (schedule.endDate !== null && candidate > schedule.endDate) return null;
    return candidate;
  }
  return null;
}

/**
 * New anchor so a rule only counts from `today` on: used when it is resumed after a pause
 * or when its frequency or day changes. Past occurrences are never generated again.
 */
export function anchorFrom(schedule: RecurringSchedule, today: Date): string {
  return nextOccurrence(schedule, today) ?? toCalendarDate(today);
}

export interface UpcomingRule extends RecurringSchedule {
  type: 'expense' | 'income';
  amount: number;
  /** Paused rules don't generate anything. */
  pausedAt: string | null;
}

/**
 * Recurring expenses still to come this month, after today (docs/05 › Disponible hoy:
 * "comprometido"). Today's occurrence is already a movement, so it isn't counted again.
 */
export function upcomingExpensesThisMonth(rules: readonly UpcomingRule[], today: Date): number {
  const tomorrow = toCalendarDate(addDays(today, 1));
  const lastDay = toCalendarDate(new Date(today.getFullYear(), today.getMonth() + 1, 0));
  if (tomorrow > lastDay) return 0;
  return rules
    .filter((rule) => rule.type === 'expense' && rule.pausedAt === null)
    .reduce((sum, rule) => sum + rule.amount * occurrencesBetween(rule, tomorrow, lastDay).length, 0);
}
