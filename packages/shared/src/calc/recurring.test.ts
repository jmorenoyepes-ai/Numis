import { describe, expect, it } from 'vitest';
import {
  anchorFrom,
  dueOccurrences,
  nextOccurrence,
  occurrencesBetween,
  upcomingExpensesThisMonth,
  type RecurringSchedule,
} from './recurring';

const day = (y: number, m: number, d: number) => new Date(y, m - 1, d, 10);
const monthly = (anchorDate: string, endDate: string | null = null): RecurringSchedule => ({
  frequency: 'monthly',
  anchorDate,
  endDate,
});

describe('dueOccurrences', () => {
  it('HU-54: arriendo el 5, abro la app el 7 → una sola ocurrencia del 5', () => {
    expect(dueOccurrences(monthly('2026-12-05'), day(2026, 12, 7))).toEqual(['2026-12-05']);
  });

  it('genera las que faltan si no abrí la app en meses', () => {
    expect(dueOccurrences(monthly('2026-10-05'), day(2026, 12, 7))).toEqual(['2026-10-05', '2026-11-05', '2026-12-05']);
  });

  it('nada antes del primer día', () => {
    expect(dueOccurrences(monthly('2026-12-20'), day(2026, 12, 7))).toEqual([]);
  });

  it('día 31 cae en el último día de los meses cortos y vuelve al 31', () => {
    expect(dueOccurrences(monthly('2027-01-31'), day(2027, 3, 31))).toEqual(['2027-01-31', '2027-02-28', '2027-03-31']);
    expect(dueOccurrences(monthly('2028-01-31'), day(2028, 2, 29))).toEqual(['2028-01-31', '2028-02-29']);
  });

  it('diario, semanal y quincenal', () => {
    expect(dueOccurrences({ frequency: 'daily', anchorDate: '2026-12-01', endDate: null }, day(2026, 12, 3))).toEqual([
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
    ]);
    expect(dueOccurrences({ frequency: 'weekly', anchorDate: '2026-12-01', endDate: null }, day(2026, 12, 15))).toEqual([
      '2026-12-01',
      '2026-12-08',
      '2026-12-15',
    ]);
    expect(dueOccurrences({ frequency: 'biweekly', anchorDate: '2026-12-01', endDate: null }, day(2026, 12, 31))).toEqual([
      '2026-12-01',
      '2026-12-15',
      '2026-12-29',
    ]);
  });

  it('respeta la fecha final', () => {
    expect(dueOccurrences(monthly('2026-10-05', '2026-11-30'), day(2026, 12, 7))).toEqual(['2026-10-05', '2026-11-05']);
  });

  it('cruza el cambio de año', () => {
    expect(dueOccurrences(monthly('2026-11-15'), day(2027, 1, 20))).toEqual(['2026-11-15', '2026-12-15', '2027-01-15']);
  });
});

describe('occurrencesBetween', () => {
  it('solo las del tramo pedido, aunque el ancla sea vieja', () => {
    expect(occurrencesBetween({ frequency: 'weekly', anchorDate: '2025-01-06', endDate: null }, '2026-12-01', '2026-12-14')).toEqual([
      '2026-12-07',
      '2026-12-14',
    ]);
    expect(occurrencesBetween(monthly('2025-03-31'), '2026-02-01', '2026-03-31')).toEqual(['2026-02-28', '2026-03-31']);
  });
});

describe('nextOccurrence y anchorFrom', () => {
  it('la próxima en o después de la fecha', () => {
    expect(nextOccurrence(monthly('2026-01-05'), day(2026, 12, 5))).toBe('2026-12-05');
    expect(nextOccurrence(monthly('2026-01-05'), day(2026, 12, 6))).toBe('2027-01-05');
    expect(nextOccurrence(monthly('2026-01-05', '2026-12-31'), day(2026, 12, 6))).toBeNull();
  });

  it('al reanudar no se cobran las ocurrencias de la pausa', () => {
    const schedule = monthly('2026-01-05');
    const anchor = anchorFrom(schedule, day(2026, 12, 7));
    expect(anchor).toBe('2027-01-05');
    expect(dueOccurrences({ ...schedule, anchorDate: anchor }, day(2026, 12, 7))).toEqual([]);
  });
});

describe('upcomingExpensesThisMonth', () => {
  const base = { endDate: null, pausedAt: null };
  it('suma los gastos que faltan después de hoy hasta fin de mes', () => {
    const total = upcomingExpensesThisMonth(
      [
        { ...base, frequency: 'monthly', anchorDate: '2026-01-05', type: 'expense', amount: 800_000 }, // ya pasó el 5
        { ...base, frequency: 'monthly', anchorDate: '2026-01-20', type: 'expense', amount: 50_000 },
        { ...base, frequency: 'weekly', anchorDate: '2026-12-01', type: 'expense', amount: 10_000 }, // 15, 22, 29
        { ...base, frequency: 'monthly', anchorDate: '2026-01-25', type: 'income', amount: 2_000_000 },
        { ...base, frequency: 'monthly', anchorDate: '2026-01-28', type: 'expense', amount: 99_000, pausedAt: '2026-11-01T00:00:00.000Z' },
      ],
      day(2026, 12, 8),
    );
    expect(total).toBe(50_000 + 3 * 10_000);
  });

  it('el último día del mes no queda nada por venir', () => {
    expect(
      upcomingExpensesThisMonth([{ ...base, frequency: 'daily', anchorDate: '2026-12-01', type: 'expense', amount: 1_000 }], day(2026, 12, 31)),
    ).toBe(0);
  });
});
