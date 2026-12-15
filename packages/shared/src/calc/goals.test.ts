import { describe, expect, it } from 'vitest';
import { toCalendarDate } from '../dates';
import { goalRemaining, goalStatus, savingsPlan, savingsScenarios, type GoalState } from './goals';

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
