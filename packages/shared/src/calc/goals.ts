import { roundUpTo } from '../money';
import { addDays, daysBetween, parseCalendarDate, startOfDay } from '../dates';
import type { TransactionType } from '../schemas/entities';

/** Plan amounts are rounded up to the next $ 100 so they are easy to save. */
const PLAN_STEP = 100;

export type GoalStatus = 'active' | 'completed' | 'expired' | 'archived';

export interface GoalState {
  targetAmount: number;
  saved: number;
  /** "YYYY-MM-DD" or null. */
  deadline: string | null;
  archivedAt: string | null;
}

/** Derived status (docs/05 › Ahorrado y estado de una meta). Never stored. */
export function goalStatus(goal: GoalState, today: Date): GoalStatus {
  if (goal.archivedAt !== null) return 'archived';
  if (goal.saved >= goal.targetAmount) return 'completed';
  if (goal.deadline !== null && daysBetween(parseCalendarDate(goal.deadline), today) > 0) {
    return 'expired';
  }
  return 'active';
}

export function goalRemaining(goal: Pick<GoalState, 'targetAmount' | 'saved'>): number {
  return Math.max(goal.targetAmount - goal.saved, 0);
}

export interface SavingsPlan {
  remaining: number;
  /** Days left counting today. */
  daysLeft: number;
  daily: number;
  weekly: number;
  monthly: number;
}

/**
 * How much to save per day/week/month to reach the goal on time (RF-GOAL-03).
 * Returns null when the goal has no deadline or the deadline already passed.
 */
export function savingsPlan(goal: GoalState, today: Date): SavingsPlan | null {
  if (goal.deadline === null) return null;
  const daysLeft = daysBetween(today, parseCalendarDate(goal.deadline)) + 1;
  if (daysLeft <= 0) return null;

  const remaining = goalRemaining(goal);
  const perDays = (days: number) =>
    remaining === 0 ? 0 : roundUpTo(Math.min(remaining, (remaining * days) / daysLeft), PLAN_STEP);

  return { remaining, daysLeft, daily: perDays(1), weekly: perDays(7), monthly: perDays(30) };
}

export interface SavingsScenario {
  dailyAmount: number;
  /** Local date when the goal would be reached. */
  reachedOn: Date;
  days: number;
}

/**
 * For goals without deadline: "Si ahorras $ 5.000 al día, llegas el 3 de marzo" (RF-GOAL-04).
 */
export function savingsScenarios(
  goal: Pick<GoalState, 'targetAmount' | 'saved'>,
  today: Date,
  dailyAmounts: readonly number[] = [2_000, 5_000, 10_000],
): SavingsScenario[] {
  const remaining = goalRemaining(goal);
  if (remaining === 0) return [];
  return dailyAmounts
    .filter((daily) => daily > 0)
    .map((dailyAmount) => {
      const days = Math.ceil(remaining / dailyAmount);
      return { dailyAmount, days, reachedOn: addDays(startOfDay(today), days - 1) };
    });
}

/** The transaction fields the saved amount needs. */
export interface GoalMovement {
  type: TransactionType;
  amount: number;
  goal_id: string | null;
  deleted_at: string | null;
}

/** Saved in each goal: deposits − withdrawals (docs/05 › Ahorrado y estado de una meta). */
export function savedByGoal(movements: readonly GoalMovement[]): Map<string, number> {
  const saved = new Map<string, number>();
  for (const m of movements) {
    if (m.deleted_at !== null || m.goal_id === null) continue;
    const delta = m.type === 'goal_deposit' ? m.amount : m.type === 'goal_withdrawal' ? -m.amount : 0;
    if (delta !== 0) saved.set(m.goal_id, (saved.get(m.goal_id) ?? 0) + delta);
  }
  return saved;
}

/** Progress from 0 to 1 for the bar (never more than 1). */
export function goalProgress(goal: Pick<GoalState, 'targetAmount' | 'saved'>): number {
  if (goal.targetAmount <= 0) return 0;
  return Math.min(Math.max(goal.saved / goal.targetAmount, 0), 1);
}

/** Days before the deadline of the "falta poco" notice (RF-NOTIF-03). */
export const GOAL_DUE_SOON_DAYS = 7;
/** Local hour the goal notices are shown. */
export const GOAL_NOTICE_HOUR = 9;

export interface GoalReminder {
  kind: 'due-soon' | 'expired';
  at: Date;
}

/**
 * Local notifications to schedule for a goal (RF-NOTIF-03, HU-34): 7 days before the
 * deadline, and the morning after it if the goal is still not reached. Only future ones;
 * none for goals without deadline, reached or archived.
 */
export function goalReminders(goal: GoalState, now: Date): GoalReminder[] {
  if (goal.deadline === null || goalStatus(goal, now) !== 'active') return [];
  const deadline = parseCalendarDate(goal.deadline);
  const at = (days: number) => {
    const d = addDays(deadline, days);
    return new Date(d.getFullYear(), d.getMonth(), d.getDate(), GOAL_NOTICE_HOUR);
  };
  const reminders: GoalReminder[] = [
    { kind: 'due-soon', at: at(-GOAL_DUE_SOON_DAYS) },
    { kind: 'expired', at: at(1) },
  ];
  return reminders.filter((r) => r.at.getTime() > now.getTime());
}
