/**
 * Period helpers (RNF-14, RF-REP-01). All ranges use the device's local time zone;
 * weeks run Monday 00:00 → Sunday 23:59:59.999.
 */

export type Period = 'day' | 'week' | 'month';

export interface DateRange {
  /** Inclusive start. */
  start: Date;
  /** Exclusive end. */
  end: Date;
}

export const MS_PER_DAY = 86_400_000;

export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

export function startOfWeek(date: Date): Date {
  const day = date.getDay(); // 0 = Sunday
  const diffToMonday = day === 0 ? -6 : 1 - day;
  return addDays(startOfDay(date), diffToMonday);
}

export function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export function periodRange(period: Period, date: Date): DateRange {
  switch (period) {
    case 'day': {
      const start = startOfDay(date);
      return { start, end: addDays(start, 1) };
    }
    case 'week': {
      const start = startOfWeek(date);
      return { start, end: addDays(start, 7) };
    }
    case 'month': {
      const start = startOfMonth(date);
      return { start, end: new Date(start.getFullYear(), start.getMonth() + 1, 1) };
    }
  }
}

/** The period right before the one containing `date`. */
export function previousPeriodRange(period: Period, date: Date): DateRange {
  const { start } = periodRange(period, date);
  return periodRange(period, addDays(start, -1));
}

/** Whole calendar days between two dates (b − a), ignoring the time of day and DST. */
export function daysBetween(a: Date, b: Date): number {
  const utcA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const utcB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((utcB - utcA) / MS_PER_DAY);
}

/** Days left in the month counting today (used by "disponible hoy"). */
export function daysLeftInMonth(date: Date): number {
  const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0);
  return daysBetween(date, lastDay) + 1;
}

/** Parses a calendar date "YYYY-MM-DD" as local midnight. */
export function parseCalendarDate(value: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) throw new Error(`Invalid calendar date: ${value}`);
  const [, y, m, d] = match;
  return new Date(Number(y), Number(m) - 1, Number(d));
}

/** Formats a local date as "YYYY-MM-DD". */
export function toCalendarDate(date: Date): string {
  const y = date.getFullYear().toString().padStart(4, '0');
  const m = (date.getMonth() + 1).toString().padStart(2, '0');
  const d = date.getDate().toString().padStart(2, '0');
  return `${y}-${m}-${d}`;
}
