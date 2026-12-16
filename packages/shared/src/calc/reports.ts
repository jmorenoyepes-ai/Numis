import { addDays, daysBetween, periodRange, previousPeriodRange, startOfDay, type DateRange, type Period } from '../dates';
import { periodTotals, type MovementLike, type PeriodTotals } from './movements';

/*
 * Reports (RF-REP-01..07, HU-30, HU-31; docs/05 › Reportes). Pure functions over the
 * movements already read from SQLite: they work without internet (RF-REP-07).
 * Transfers and goal movements are not income nor expense.
 */

/** The transaction fields a report needs. */
export interface ReportMovement extends MovementLike {
  pocket_id: string;
  category_id: string | null;
}

export interface ReportOptions {
  period: Period;
  /** Any instant inside the period to show. */
  date: Date;
  /** "Now": decides how many days of the current period have passed. */
  today: Date;
  /** Only movements of this pocket (RF-REP-06). */
  pocketId?: string;
}

/** One bar of the chart (RF-REP-03): an hour of the day, or a day of the week or month. */
export interface ReportBar {
  start: Date;
  income: number;
  expense: number;
}

/** One slice of the expenses donut (RF-REP-04). `categoryId` null = "Sin categoría". */
export interface CategorySlice {
  categoryId: string | null;
  amount: number;
  /** Whole percent; the slices add up to exactly 100. */
  percent: number;
}

export interface Report extends PeriodTotals {
  period: Period;
  range: DateRange;
  /** Days that count for the averages: in the current period only the days up to today. */
  daysCounted: number;
  /** Rounded to whole pesos (RF-REP-02). 0 when no day has passed yet. */
  dailyAverage: { income: number; expense: number };
  /** Income and expense movements (transfers and goals don't count). */
  count: number;
  expenseCount: number;
  /** Average expense per expense movement, rounded to whole pesos. */
  averageExpense: number;
  bars: ReportBar[];
  /** Biggest first. */
  byCategory: CategorySlice[];
}

const isIncomeOrExpense = (m: MovementLike) => m.type === 'income' || m.type === 'expense';

function inRange<T extends ReportMovement>(movements: readonly T[], range: DateRange, pocketId?: string): T[] {
  const from = range.start.getTime();
  const to = range.end.getTime();
  return movements.filter((m) => {
    if (m.deleted_at !== null || !isIncomeOrExpense(m)) return false;
    if (pocketId !== undefined && m.pocket_id !== pocketId) return false;
    const at = new Date(m.occurred_at).getTime();
    return at >= from && at < to;
  });
}

/** Days of `range` that already started by `today` (all of them for a past period, 0 for a future one). */
export function daysElapsed(range: DateRange, today: Date): number {
  const total = daysBetween(range.start, range.end);
  if (today.getTime() < range.start.getTime()) return 0;
  if (today.getTime() >= range.end.getTime()) return total;
  return Math.min(daysBetween(range.start, today) + 1, total);
}

/** Moves `date` `steps` periods back (negative) or forward: the swipe of HU-30. */
export function shiftPeriod(period: Period, date: Date, steps: number): Date {
  switch (period) {
    case 'day':
      return addDays(startOfDay(date), steps);
    case 'week':
      return addDays(startOfDay(date), steps * 7);
    case 'month':
      return new Date(date.getFullYear(), date.getMonth() + steps, 1);
  }
}

/**
 * What to read from the database to show a period and its comparison: from the start of
 * the previous period to the end of the shown one.
 */
export function reportLoadRange(period: Period, date: Date): DateRange {
  return { start: previousPeriodRange(period, date).start, end: periodRange(period, date).end };
}

function bars(movements: readonly ReportMovement[], period: Period, range: DateRange): ReportBar[] {
  const result: ReportBar[] = [];
  if (period === 'day') {
    const { start } = range;
    for (let h = 0; h < 24; h++) {
      result.push({ start: new Date(start.getFullYear(), start.getMonth(), start.getDate(), h), income: 0, expense: 0 });
    }
  } else {
    const days = daysBetween(range.start, range.end);
    for (let d = 0; d < days; d++) result.push({ start: addDays(range.start, d), income: 0, expense: 0 });
  }
  for (const m of movements) {
    const at = new Date(m.occurred_at);
    const bar = result[period === 'day' ? at.getHours() : daysBetween(range.start, at)];
    if (!bar) continue;
    if (m.type === 'income') bar.income += m.amount;
    else bar.expense += m.amount;
  }
  return result;
}

/** Whole percents that add up to 100 (largest remainder), so the donut legend never shows 99 % or 101 %. */
function wholePercents(amounts: readonly number[]): number[] {
  const total = amounts.reduce((a, b) => a + b, 0);
  if (total === 0) return amounts.map(() => 0);
  const exact = amounts.map((a) => (a * 100) / total);
  const result = exact.map(Math.floor);
  const missing = 100 - result.reduce((a, b) => a + b, 0);
  exact
    .map((value, index) => ({ index, rest: value - Math.floor(value) }))
    .sort((a, b) => b.rest - a.rest || a.index - b.index)
    .slice(0, missing)
    .forEach(({ index }) => {
      result[index] = (result[index] ?? 0) + 1;
    });
  return result;
}

function byCategory(movements: readonly ReportMovement[]): CategorySlice[] {
  const sums = new Map<string | null, number>();
  for (const m of movements) {
    if (m.type === 'expense') sums.set(m.category_id, (sums.get(m.category_id) ?? 0) + m.amount);
  }
  const sorted = [...sums.entries()].sort((a, b) => b[1] - a[1]);
  const percents = wholePercents(sorted.map(([, amount]) => amount));
  return sorted.map(([categoryId, amount], i) => ({ categoryId, amount, percent: percents[i] ?? 0 }));
}

/** The report of one day, week (Monday to Sunday) or month (RF-REP-01..04, HU-30). */
export function buildReport(movements: readonly ReportMovement[], options: ReportOptions): Report {
  const { period, date, today, pocketId } = options;
  const range = periodRange(period, date);
  const shown = inRange(movements, range, pocketId);
  const totals = periodTotals(shown);
  const daysCounted = daysElapsed(range, today);
  const expenseCount = shown.filter((m) => m.type === 'expense').length;
  const perDay = (amount: number) => (daysCounted === 0 ? 0 : Math.round(amount / daysCounted));
  return {
    period,
    range,
    ...totals,
    daysCounted,
    dailyAverage: { income: perDay(totals.income), expense: perDay(totals.expense) },
    count: shown.length,
    expenseCount,
    averageExpense: expenseCount === 0 ? 0 : Math.round(totals.expense / expenseCount),
    bars: bars(shown, period, range),
    byCategory: byCategory(shown),
  };
}

export interface PeriodComparison {
  current: PeriodTotals;
  previous: PeriodTotals;
  /** Whole percent of change against the previous period; null when the previous had nothing to compare. */
  expenseChange: number | null;
  incomeChange: number | null;
  /** True when the period is still running and only the same stretch of the previous one was compared. */
  partial: boolean;
}

const change = (current: number, previous: number) =>
  previous === 0 ? null : Math.round(((current - previous) * 100) / previous);

/**
 * "Gastaste 12 % más que la semana pasada" (RF-REP-05, HU-31). If the period is still
 * running it is compared with the same stretch of the previous one (Monday–Wednesday
 * against Monday–Wednesday; docs/05 › Reportes).
 */
export function comparePeriods(movements: readonly ReportMovement[], options: ReportOptions): PeriodComparison {
  const { period, date, today, pocketId } = options;
  const range = periodRange(period, date);
  const previousRange = previousPeriodRange(period, date);
  const totalDays = daysBetween(range.start, range.end);
  const elapsed = daysElapsed(range, today);
  const partial = elapsed > 0 && elapsed < totalDays;

  const currentRange = partial ? { start: range.start, end: addDays(range.start, elapsed) } : range;
  const previousEnd = addDays(previousRange.start, elapsed);
  const comparedPrevious =
    partial && previousEnd.getTime() < previousRange.end.getTime()
      ? { start: previousRange.start, end: previousEnd }
      : previousRange;

  const current = periodTotals(inRange(movements, currentRange, pocketId));
  const previous = periodTotals(inRange(movements, comparedPrevious, pocketId));
  return {
    current,
    previous,
    expenseChange: change(current.expense, previous.expense),
    incomeChange: change(current.income, previous.income),
    partial,
  };
}
