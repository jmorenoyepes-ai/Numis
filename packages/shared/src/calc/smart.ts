import {
  type DateRange,
  daysBetween,
  daysLeftInMonth,
  parseCalendarDate,
  periodRange,
} from '../dates';
import { roundUpDifference } from '../money';

/*
 * Financial intelligence (Fase 5): budgets, ant expenses, "disponible hoy" and round-ups.
 * Formulas in docs/05 › Cálculos derivados. Nothing here is stored.
 */

// ── Budgets (RF-SMART-01, RF-NOTIF-02) ──────────────────────────────────────

export type BudgetPeriod = 'weekly' | 'monthly';
export type BudgetLevel = 'ok' | 'warning' | 'over';

/** Thresholds that trigger a notice. */
export const BUDGET_THRESHOLDS = [80, 100] as const;
export type BudgetThreshold = (typeof BUDGET_THRESHOLDS)[number];

export interface BudgetStatus {
  limit: number;
  spent: number;
  /** What is left, never negative. */
  remaining: number;
  /** How much the limit was exceeded by, 0 if not. */
  overBy: number;
  /** Whole percent spent (rounded down; may go over 100). */
  percent: number;
  level: BudgetLevel;
}

/** The week (Monday–Sunday) or month containing `date`. */
export function budgetRange(period: BudgetPeriod, date: Date): DateRange {
  return periodRange(period === 'weekly' ? 'week' : 'month', date);
}

export function budgetStatus(limit: number, spent: number): BudgetStatus {
  const percent = limit > 0 ? Math.floor((spent * 100) / limit) : 0;
  return {
    limit,
    spent,
    remaining: Math.max(limit - spent, 0),
    overBy: Math.max(spent - limit, 0),
    percent,
    level: percent >= 100 ? 'over' : percent >= 80 ? 'warning' : 'ok',
  };
}

/**
 * Highest threshold a new expense crossed (spent went from `before` to `after`), or null.
 * Crossing happens once per period, so the notice isn't repeated with every expense.
 */
export function crossedBudgetThreshold(
  limit: number,
  before: number,
  after: number,
): BudgetThreshold | null {
  const was = budgetStatus(limit, before).percent;
  const now = budgetStatus(limit, after).percent;
  for (const threshold of [...BUDGET_THRESHOLDS].reverse()) {
    if (was < threshold && now >= threshold) return threshold;
  }
  return null;
}

// ── Ant expenses (RF-SMART-02) ──────────────────────────────────────────────

export const DEFAULT_ANT_THRESHOLD = 10_000;
export const WEEKS_PER_YEAR = 52;

/** `prefs.ant_threshold`, or the default when it is missing or invalid. */
export function antThreshold(value: unknown): number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0
    ? value
    : DEFAULT_ANT_THRESHOLD;
}

export interface AntSummary {
  count: number;
  /** Total of the week. */
  total: number;
  /** "Al año serían ~$ X": weekly total × 52. */
  yearly: number;
}

/** Small expenses (strictly below the threshold) of one week. Pass only that week's expenses. */
export function antSummary(expenses: readonly { amount: number }[], threshold: number): AntSummary {
  const ants = expenses.filter((e) => e.amount < threshold);
  const total = ants.reduce((sum, e) => sum + e.amount, 0);
  return { count: ants.length, total, yearly: total * WEEKS_PER_YEAR };
}

/** Weekly ant summary notice: Sunday 7 p. m. (RF-NOTIF-04). */
export const ANT_NOTICE_WEEKDAY = 0;
export const ANT_NOTICE_HOUR = 19;

/** The next `count` Sundays at 7 p. m. after `now`. */
export function antNoticeTimes(now: Date, count = 2): Date[] {
  const times: Date[] = [];
  const daysToSunday = (7 - now.getDay() + ANT_NOTICE_WEEKDAY) % 7;
  let next = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + daysToSunday,
    ANT_NOTICE_HOUR,
  );
  if (next.getTime() <= now.getTime())
    next = new Date(next.getFullYear(), next.getMonth(), next.getDate() + 7, ANT_NOTICE_HOUR);
  for (let i = 0; i < count; i++) {
    times.push(
      new Date(next.getFullYear(), next.getMonth(), next.getDate() + 7 * i, ANT_NOTICE_HOUR),
    );
  }
  return times;
}

// ── Disponible hoy (RF-SMART-03) ────────────────────────────────────────────

export interface GoalCommitment {
  /** What the goal still needs (target − saved). Contributions already lower it. */
  remaining: number;
  /** Local deadline "YYYY-MM-DD". */
  deadline: string;
}

/**
 * Part of each active goal with a deadline that falls in what is left of this month, saving the
 * same every day until the deadline: falta × días_del_mes_que_quedan / días_hasta_la_meta
 * (all of it when the deadline is this month). Expired goals and goals without deadline don't
 * count. Rounded up to the peso, never more than what the goal needs.
 *
 * Before it reserved a 30-day plan even on the 17th, so a big goal swallowed everything.
 */
export function goalsCommitted(goals: readonly GoalCommitment[], today: Date): number {
  const monthDays = daysLeftInMonth(today);
  return goals.reduce((sum, g) => {
    const goalDays = daysBetween(today, parseCalendarDate(g.deadline)) + 1;
    if (goalDays <= 0 || g.remaining <= 0) return sum;
    const share = Math.ceil((g.remaining * Math.min(monthDays, goalDays)) / goalDays);
    return sum + Math.min(g.remaining, share);
  }, 0);
}

export interface AvailableTodayInput {
  totalBalance: number;
  /** Expenses dated today. */
  spentToday: number;
  /** Upcoming recurring expenses this month + what goals still need this month. */
  committed: number;
  today: Date;
}

export interface AvailableToday {
  /** How the day started: balance + what was spent today. */
  base: number;
  committed: number;
  daysLeft: number;
  /** What can be spent per day until the end of the month. */
  dailyAllowance: number;
  /** What is left for today, never negative. */
  available: number;
  /** "Hoy ya te pasaste $ X"; 0 if not, and always 0 when `shortfall` > 0. */
  overspent: number;
  /**
   * The month's commitments (recurring + goals) need more than the day started with. Then there
   * is no daily allowance, but spending a little is not "te pasaste": the plan is what doesn't fit.
   */
  shortfall: number;
}

export function availableToday(input: AvailableTodayInput): AvailableToday {
  const base = input.totalBalance + input.spentToday;
  const daysLeft = daysLeftInMonth(input.today);
  const shortfall = Math.max(0, input.committed - base);
  const dailyAllowance = Math.max(0, Math.floor((base - input.committed) / daysLeft));
  const left = dailyAllowance - input.spentToday;
  return {
    base,
    committed: input.committed,
    daysLeft,
    dailyAllowance,
    available: Math.max(left, 0),
    overspent: shortfall > 0 ? 0 : Math.max(-left, 0),
    shortfall,
  };
}

// ── Round-up to a goal (RF-SMART-04) ────────────────────────────────────────

export type RoundupMode = 'ask' | 'auto' | 'off';
export type RoundupStep = 500 | 1000 | 5000;

export interface RoundupPrefs {
  mode: RoundupMode;
  step: RoundupStep;
  goalId: string | null;
}

export const DEFAULT_ROUNDUP: RoundupPrefs = { mode: 'off', step: 1000, goalId: null };

/** `prefs.roundup` ({ mode, step, goal_id }) with safe defaults. Off until the user turns it on. */
export function roundupPrefs(value: unknown): RoundupPrefs {
  if (typeof value !== 'object' || value === null) return DEFAULT_ROUNDUP;
  const raw = value as Record<string, unknown>;
  const mode: RoundupMode = raw.mode === 'ask' || raw.mode === 'auto' ? raw.mode : 'off';
  const step: RoundupStep = raw.step === 500 || raw.step === 5000 ? raw.step : 1000;
  const goalId = typeof raw.goal_id === 'string' && raw.goal_id !== '' ? raw.goal_id : null;
  return { mode: goalId === null ? 'off' : mode, step, goalId };
}

/** Amount to send to the goal after an expense, or 0 when there is nothing to propose. */
export function roundupFor(amount: number, prefs: RoundupPrefs): number {
  if (prefs.mode === 'off' || prefs.goalId === null) return 0;
  return roundUpDifference(amount, prefs.step);
}
