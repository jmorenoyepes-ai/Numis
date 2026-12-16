import { describe, expect, it } from 'vitest';
import type { TransactionType } from '../schemas/entities';
import { buildReport, comparePeriods, daysElapsed, reportLoadRange, shiftPeriod, type ReportMovement } from './reports';

/** A movement at a local date and time. */
const mv = (
  type: TransactionType,
  amount: number,
  at: Date,
  extra: Partial<ReportMovement> = {},
): ReportMovement => ({
  type,
  amount,
  occurred_at: at.toISOString(),
  deleted_at: null,
  pocket_id: 'nequi',
  category_id: type === 'expense' ? 'comida' : null,
  ...extra,
});

// Wednesday 16 Dec 2026, 18:00 local. The week runs Mon 14 → Sun 20.
const today = new Date(2026, 11, 16, 18, 0);
const day = (d: number, h = 12) => new Date(2026, 11, d, h);

describe('buildReport (RF-REP-01..04, HU-30)', () => {
  const movements = [
    mv('expense', 10_000, day(14, 8), { category_id: 'transporte' }),
    mv('expense', 20_000, day(15)),
    mv('income', 90_000, day(15, 9)),
    mv('expense', 3_000, day(16, 7), { category_id: null }),
    mv('transfer', 50_000, day(16)),
    mv('goal_deposit', 30_000, day(16)),
    mv('expense', 99_000, day(16), { deleted_at: day(16).toISOString() }),
    mv('expense', 7_000, day(13)), // Sunday of the previous week
    mv('expense', 5_000, day(21)), // Monday of the next week
  ];

  it('adds income and expense of the week, without transfers, goals nor deleted movements', () => {
    const r = buildReport(movements, { period: 'week', date: today, today });
    expect(r).toMatchObject({ income: 90_000, expense: 33_000, net: 57_000, count: 4, expenseCount: 3 });
    expect(r.range.start).toEqual(new Date(2026, 11, 14));
    expect(r.range.end).toEqual(new Date(2026, 11, 21));
  });

  it('averages per day only over the days that passed (Mon–Wed = 3)', () => {
    const r = buildReport(movements, { period: 'week', date: today, today });
    expect(r.daysCounted).toBe(3);
    expect(r.dailyAverage).toEqual({ income: 30_000, expense: 11_000 });
    expect(r.averageExpense).toBe(11_000);
  });

  it('a past week averages over its 7 days', () => {
    const r = buildReport(movements, { period: 'week', date: day(8), today });
    expect(r.daysCounted).toBe(7);
    expect(r.expense).toBe(7_000);
    expect(r.dailyAverage.expense).toBe(1_000);
  });

  it('has one bar per day of the week and per hour of the day', () => {
    const week = buildReport(movements, { period: 'week', date: today, today });
    expect(week.bars).toHaveLength(7);
    expect(week.bars.map((b) => b.expense)).toEqual([10_000, 20_000, 3_000, 0, 0, 0, 0]);
    expect(week.bars[1]?.income).toBe(90_000);

    const dayReport = buildReport(movements, { period: 'day', date: today, today });
    expect(dayReport.bars).toHaveLength(24);
    expect(dayReport.bars[7]?.expense).toBe(3_000);
    expect(dayReport.bars[7]?.start).toEqual(day(16, 7));
  });

  it('has one bar per day of the month (31 in December, 28 in February)', () => {
    expect(buildReport([], { period: 'month', date: today, today }).bars).toHaveLength(31);
    expect(buildReport([], { period: 'month', date: new Date(2027, 1, 10), today }).bars).toHaveLength(28);
  });

  it('splits expenses by category, biggest first, with percents that add up to 100', () => {
    const r = buildReport(movements, { period: 'week', date: today, today });
    expect(r.byCategory).toEqual([
      { categoryId: 'comida', amount: 20_000, percent: 61 },
      { categoryId: 'transporte', amount: 10_000, percent: 30 },
      { categoryId: null, amount: 3_000, percent: 9 },
    ]);

    const thirds = buildReport(
      [mv('expense', 1, day(14), { category_id: 'a' }), mv('expense', 1, day(14), { category_id: 'b' }), mv('expense', 1, day(14), { category_id: 'c' })],
      { period: 'week', date: today, today },
    );
    expect(thirds.byCategory.reduce((s, c) => s + c.percent, 0)).toBe(100);
  });

  it('filters by pocket (RF-REP-06)', () => {
    const r = buildReport([...movements, mv('expense', 4_000, day(15), { pocket_id: 'efectivo' })], {
      period: 'week',
      date: today,
      today,
      pocketId: 'efectivo',
    });
    expect(r).toMatchObject({ expense: 4_000, income: 0, count: 1 });
  });

  it('an empty or future period has zeros, not NaN', () => {
    const r = buildReport([], { period: 'week', date: day(28), today });
    expect(r).toMatchObject({ income: 0, expense: 0, daysCounted: 0, averageExpense: 0 });
    expect(r.dailyAverage).toEqual({ income: 0, expense: 0 });
    expect(r.byCategory).toEqual([]);
  });
});

describe('comparePeriods (RF-REP-05, HU-31)', () => {
  it('$ 112.000 this week against $ 100.000 the last one → 12 % more', () => {
    const lastSunday = new Date(2026, 11, 20, 20);
    const r = comparePeriods([mv('expense', 112_000, day(15)), mv('expense', 100_000, day(8))], {
      period: 'week',
      date: lastSunday,
      today: new Date(2026, 11, 22),
    });
    expect(r).toMatchObject({ expenseChange: 12, partial: false });
  });

  it('a running week is compared with the same days of the previous one', () => {
    const r = comparePeriods(
      [
        mv('expense', 30_000, day(15)), // this Tuesday
        mv('expense', 20_000, day(8)), // last Tuesday: counts
        mv('expense', 80_000, day(11)), // last Friday: after the stretch, doesn't count
      ],
      { period: 'week', date: today, today },
    );
    expect(r).toMatchObject({ partial: true, expenseChange: 50, previous: { expense: 20_000 } });
  });

  it('less spending gives a negative change, and nothing before gives null', () => {
    const r = comparePeriods([mv('expense', 75_000, day(15)), mv('expense', 100_000, day(8))], { period: 'week', date: today, today });
    expect(r.expenseChange).toBe(-25);
    expect(r.incomeChange).toBeNull();
  });

  it('a long month is compared with a shorter previous month without going past it', () => {
    // 31 March vs February (28 days): the whole of February.
    const r = comparePeriods([mv('expense', 10_000, new Date(2027, 2, 31)), mv('expense', 10_000, new Date(2027, 1, 28))], {
      period: 'month',
      date: new Date(2027, 2, 31),
      today: new Date(2027, 2, 31, 9),
    });
    expect(r.previous.expense).toBe(10_000);
    expect(r.expenseChange).toBe(0);
  });
});

describe('period helpers', () => {
  it('shifts days, weeks and months', () => {
    expect(shiftPeriod('day', today, -1)).toEqual(new Date(2026, 11, 15));
    expect(shiftPeriod('week', today, -1)).toEqual(new Date(2026, 11, 9));
    expect(shiftPeriod('month', new Date(2027, 0, 31), 1)).toEqual(new Date(2027, 1, 1));
  });

  it('loads from the start of the previous period to the end of the shown one', () => {
    expect(reportLoadRange('week', today)).toEqual({ start: new Date(2026, 11, 7), end: new Date(2026, 11, 21) });
  });

  it('counts elapsed days', () => {
    const week = { start: new Date(2026, 11, 14), end: new Date(2026, 11, 21) };
    expect(daysElapsed(week, new Date(2026, 11, 14, 0, 1))).toBe(1);
    expect(daysElapsed(week, new Date(2026, 11, 20, 23))).toBe(7);
    expect(daysElapsed(week, new Date(2026, 11, 13))).toBe(0);
  });
});
