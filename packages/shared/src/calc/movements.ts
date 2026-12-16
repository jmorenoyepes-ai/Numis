import { toCalendarDate } from '../dates';
import type { TransactionType } from '../schemas/entities';

/** The transaction fields the movement calculations need. */
export interface MovementLike {
  type: TransactionType;
  amount: number;
  occurred_at: string;
  deleted_at: string | null;
}

/** Money in and out of a period. */
export interface PeriodTotals {
  income: number;
  expense: number;
  /** income − expense (can be negative). */
  net: number;
}

/**
 * Income and expense of a set of movements (RF-POCKET-05, HU-14): transfers and goal
 * movements only move money between the user's own places, so they don't count.
 */
export function periodTotals(movements: readonly MovementLike[]): PeriodTotals {
  let income = 0;
  let expense = 0;
  for (const m of movements) {
    if (m.deleted_at !== null) continue;
    if (m.type === 'income') income += m.amount;
    else if (m.type === 'expense') expense += m.amount;
  }
  return { income, expense, net: income - expense };
}

/** One day of the movements list (RF-TX-07). */
export interface DayGroup<T extends MovementLike> extends PeriodTotals {
  /** Local calendar day "YYYY-MM-DD" (RNF-14: the device's time zone). */
  day: string;
  items: T[];
}

/**
 * Groups movements by the local day they happened, newest day first, keeping the
 * order of `movements` inside each day. Deleted movements are left out.
 */
export function groupByDay<T extends MovementLike>(movements: readonly T[]): DayGroup<T>[] {
  const groups = new Map<string, T[]>();
  for (const m of movements) {
    if (m.deleted_at !== null) continue;
    const day = toCalendarDate(new Date(m.occurred_at));
    const items = groups.get(day);
    if (items) items.push(m);
    else groups.set(day, [m]);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => (a < b ? 1 : a > b ? -1 : 0))
    .map(([day, items]) => ({ day, items, ...periodTotals(items) }));
}
