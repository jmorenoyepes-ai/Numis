import { roundUpTo } from '../money';
import { addDays, daysBetween, parseCalendarDate, startOfDay } from '../dates';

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
