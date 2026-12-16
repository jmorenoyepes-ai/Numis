import { describe, expect, it } from 'vitest';
import { toCalendarDate } from '../dates';
import { goalProgress, goalReminders, goalRemaining, goalStatus, savedByGoal, savingsPlan, savingsScenarios, type GoalState } from './goals';

const today = new Date(2026, 11, 15, 10); // 15-dec-2026, 10:00
const goal = (over: Partial<GoalState> = {}): GoalState => ({
  targetAmount: 600_000,
  saved: 0,
  deadline: null,
  archivedAt: null,
  ...over,
});

describe('savingsPlan (RF-GOAL-03, HU-32)', () => {
  it('$ 600.000 in 60 days → 10.000 / 70.000 / 300.000', () => {
    // 60 days counting today: 15-dec-2026 … 12-feb-2027
    const plan = savingsPlan(goal({ deadline: '2027-02-12' }), today);
    expect(plan).toEqual({ remaining: 600_000, daysLeft: 60, daily: 10_000, weekly: 70_000, monthly: 300_000 });
  });

  it('takes savings into account and rounds up to $ 100', () => {
    const plan = savingsPlan(goal({ saved: 100_000, deadline: '2027-02-12' }), today);
    expect(plan?.daily).toBe(8_400); // 500.000 / 60 = 8.333,3
  });

  it('caps weekly and monthly at the remaining amount', () => {
    const plan = savingsPlan(goal({ deadline: '2026-12-17' }), today); // 3 days left
    expect(plan?.daily).toBe(200_000);
    expect(plan?.weekly).toBe(600_000);
    expect(plan?.monthly).toBe(600_000);
  });

  it('is zero when the goal is already reached', () => {
    const plan = savingsPlan(goal({ saved: 700_000, deadline: '2027-02-12' }), today);
    expect(plan).toMatchObject({ remaining: 0, daily: 0, weekly: 0, monthly: 0 });
  });

  it('deadline today means one day left', () => {
    expect(savingsPlan(goal({ deadline: '2026-12-15' }), today)?.daily).toBe(600_000);
  });

  it('returns null without deadline or after it passed', () => {
    expect(savingsPlan(goal(), today)).toBeNull();
    expect(savingsPlan(goal({ deadline: '2026-12-14' }), today)).toBeNull();
  });
});

describe('goalStatus', () => {
  it('derives each state', () => {
    expect(goalStatus(goal(), today)).toBe('active');
    expect(goalStatus(goal({ deadline: '2026-12-15' }), today)).toBe('active');
    expect(goalStatus(goal({ deadline: '2026-12-14' }), today)).toBe('expired');
    expect(goalStatus(goal({ saved: 600_000, deadline: '2026-12-14' }), today)).toBe('completed');
    expect(goalStatus(goal({ archivedAt: '2026-12-01T00:00:00.000Z' }), today)).toBe('archived');
  });

  it('remaining never goes below zero', () => {
    expect(goalRemaining({ targetAmount: 100, saved: 150 })).toBe(0);
  });
});

describe('savingsScenarios (RF-GOAL-04)', () => {
  it('computes when each daily amount reaches the goal', () => {
    const [two, five] = savingsScenarios(goal({ saved: 590_000 }), today, [2_000, 5_000, 0]);
    expect(two).toMatchObject({ dailyAmount: 2_000, days: 5 });
    expect(two && toCalendarDate(two.reachedOn)).toBe('2026-12-19');
    expect(five).toMatchObject({ days: 2 });
  });

  it('uses default amounts and is empty when the goal is reached', () => {
    expect(savingsScenarios(goal(), today)).toHaveLength(3);
    expect(savingsScenarios(goal({ saved: 600_000 }), today)).toEqual([]);
  });
});

describe('savedByGoal and goalProgress (HU-33)', () => {
  const at = '2026-12-16T15:00:00.000Z';
  it('adds deposits and subtracts withdrawals per goal, ignoring the rest', () => {
    const saved = savedByGoal([
      { type: 'goal_deposit', amount: 30_000, goal_id: 'viaje', deleted_at: null },
      { type: 'goal_deposit', amount: 20_000, goal_id: 'viaje', deleted_at: null },
      { type: 'goal_withdrawal', amount: 5_000, goal_id: 'viaje', deleted_at: null },
      { type: 'goal_deposit', amount: 99_000, goal_id: 'viaje', deleted_at: at },
      { type: 'goal_deposit', amount: 1_000, goal_id: 'moto', deleted_at: null },
      { type: 'expense', amount: 7_000, goal_id: null, deleted_at: null },
    ]);
    expect(saved).toEqual(new Map([['viaje', 45_000], ['moto', 1_000]]));
  });

  it('progress goes from 0 to 1', () => {
    expect(goalProgress({ targetAmount: 600_000, saved: 150_000 })).toBe(0.25);
    expect(goalProgress({ targetAmount: 600_000, saved: 700_000 })).toBe(1);
    expect(goalProgress({ targetAmount: 600_000, saved: 0 })).toBe(0);
  });
});

describe('goalReminders (RF-NOTIF-03, HU-34)', () => {
  const goal = { targetAmount: 600_000, saved: 100_000, deadline: '2027-01-31', archivedAt: null };

  it('7 days before and the morning after the deadline, at 9:00', () => {
    expect(goalReminders(goal, new Date(2026, 11, 16, 10))).toEqual([
      { kind: 'due-soon', at: new Date(2027, 0, 24, 9) },
      { kind: 'expired', at: new Date(2027, 1, 1, 9) },
    ]);
  });

  it('only future ones', () => {
    expect(goalReminders(goal, new Date(2027, 0, 28)).map((r) => r.kind)).toEqual(['expired']);
  });

  it('none without deadline, when reached, archived or already expired', () => {
    const now = new Date(2026, 11, 16);
    expect(goalReminders({ ...goal, deadline: null }, now)).toEqual([]);
    expect(goalReminders({ ...goal, saved: 600_000 }, now)).toEqual([]);
    expect(goalReminders({ ...goal, archivedAt: '2026-12-01T00:00:00.000Z' }, now)).toEqual([]);
    expect(goalReminders(goal, new Date(2027, 1, 2))).toEqual([]);
  });
});
