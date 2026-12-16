import { describe, expect, it } from 'vitest';
import { groupByDay, periodTotals, type MovementLike } from './movements';

// Local times (the device's zone), turned into the ISO UTC the database stores.
const at = (y: number, mo: number, d: number, h = 12, mi = 0) => new Date(y, mo - 1, d, h, mi).toISOString();
const tx = (type: MovementLike['type'], amount: number, occurred_at: string, deleted_at: string | null = null) => ({
  type,
  amount,
  occurred_at,
  deleted_at,
});

describe('periodTotals', () => {
  it('adds income and expenses and ignores deleted movements', () => {
    const totals = periodTotals([
      tx('income', 1_500_000, at(2026, 12, 1)),
      tx('expense', 3_200, at(2026, 12, 2)),
      tx('expense', 50_000, at(2026, 12, 2), at(2026, 12, 3)),
    ]);
    expect(totals).toEqual({ income: 1_500_000, expense: 3_200, net: 1_496_800 });
  });

  it('HU-14: a transfer or a goal movement does not change the month totals', () => {
    const base = [tx('income', 50_000, at(2026, 12, 1)), tx('expense', 8_000, at(2026, 12, 2))];
    const withMoves = [
      ...base,
      tx('transfer', 20_000, at(2026, 12, 3)),
      tx('goal_deposit', 10_000, at(2026, 12, 3)),
      tx('goal_withdrawal', 5_000, at(2026, 12, 4)),
    ];
    expect(periodTotals(withMoves)).toEqual(periodTotals(base));
  });

  it('can be negative and is zero for nothing', () => {
    expect(periodTotals([tx('expense', 999_999_999_999, at(2026, 12, 1))]).net).toBe(-999_999_999_999);
    expect(periodTotals([])).toEqual({ income: 0, expense: 0, net: 0 });
  });
});

describe('groupByDay (RF-TX-07)', () => {
  it('groups by local day, newest day first, with each day total', () => {
    const days = groupByDay([
      tx('expense', 3_200, at(2026, 12, 15, 18)),
      tx('expense', 2_000, at(2026, 12, 15, 7)),
      tx('income', 100_000, at(2026, 12, 14, 9)),
      tx('expense', 12_000, at(2026, 12, 10, 13)),
    ]);
    expect(days.map((d) => [d.day, d.items.length, d.expense, d.income])).toEqual([
      ['2026-12-15', 2, 5_200, 0],
      ['2026-12-14', 1, 0, 100_000],
      ['2026-12-10', 1, 12_000, 0],
    ]);
  });

  it('a movement at 11:30 p.m. belongs to that local day, not to the UTC one', () => {
    const [day] = groupByDay([tx('expense', 1_000, at(2026, 12, 15, 23, 30))]);
    expect(day?.day).toBe('2026-12-15');
  });

  it('keeps the given order inside a day and drops deleted movements', () => {
    const first = tx('expense', 1, at(2026, 12, 15, 9));
    const second = tx('expense', 2, at(2026, 12, 15, 10));
    const deleted = tx('expense', 3, at(2026, 12, 14), at(2026, 12, 15));
    const days = groupByDay([second, first, deleted]);
    expect(days).toHaveLength(1);
    expect(days[0]?.items).toEqual([second, first]);
  });
});
