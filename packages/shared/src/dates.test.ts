import { describe, expect, it } from 'vitest';
import {
  daysBetween,
  daysLeftInMonth,
  parseCalendarDate,
  periodRange,
  previousPeriodRange,
  startOfWeek,
  toCalendarDate,
} from './dates';

const d = (y: number, m: number, day: number, h = 0) => new Date(y, m - 1, day, h);

describe('weeks start on Monday', () => {
  it('Thursday 17-dec-2026 belongs to Monday 14 → Sunday 20', () => {
    const { start, end } = periodRange('week', d(2026, 12, 17, 15));
    expect(toCalendarDate(start)).toBe('2026-12-14');
    expect(toCalendarDate(end)).toBe('2026-12-21'); // exclusive end
  });

  it('Sunday belongs to the week that started the previous Monday', () => {
    expect(toCalendarDate(startOfWeek(d(2026, 12, 20, 23)))).toBe('2026-12-14');
  });
});

describe('periodRange', () => {
  it('day', () => {
    const { start, end } = periodRange('day', d(2026, 12, 15, 18));
    expect(start).toEqual(d(2026, 12, 15));
    expect(end).toEqual(d(2026, 12, 16));
  });

  it('month, including year change', () => {
    const { start, end } = periodRange('month', d(2026, 12, 15));
    expect(start).toEqual(d(2026, 12, 1));
    expect(end).toEqual(d(2027, 1, 1));
  });

  it('previous period', () => {
    expect(previousPeriodRange('month', d(2026, 1, 10)).start).toEqual(d(2025, 12, 1));
    expect(toCalendarDate(previousPeriodRange('week', d(2026, 12, 17)).start)).toBe('2026-12-07');
    expect(previousPeriodRange('day', d(2026, 12, 1)).start).toEqual(d(2026, 11, 30));
  });
});

describe('day counting', () => {
  it('daysBetween ignores the time of day', () => {
    expect(daysBetween(d(2026, 12, 15, 23), d(2026, 12, 16, 1))).toBe(1);
    expect(daysBetween(d(2026, 12, 15), d(2026, 12, 15, 22))).toBe(0);
    expect(daysBetween(d(2026, 12, 20), d(2026, 12, 15))).toBe(-5);
  });

  it('daysLeftInMonth counts today', () => {
    expect(daysLeftInMonth(d(2026, 12, 31))).toBe(1);
    expect(daysLeftInMonth(d(2026, 12, 1))).toBe(31);
    expect(daysLeftInMonth(d(2028, 2, 1))).toBe(29); // leap year
  });
});

describe('calendar dates', () => {
  it('round-trips YYYY-MM-DD', () => {
    expect(toCalendarDate(parseCalendarDate('2027-03-05'))).toBe('2027-03-05');
  });

  it('rejects malformed values', () => {
    expect(() => parseCalendarDate('5/3/2027')).toThrow();
  });
});
