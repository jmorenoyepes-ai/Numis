import { describe, expect, it } from 'vitest';
import {
  antNoticeTimes,
  antSummary,
  antThreshold,
  availableToday,
  budgetRange,
  budgetStatus,
  crossedBudgetThreshold,
  DEFAULT_ANT_THRESHOLD,
  goalsCommitted,
  roundupFor,
  roundupPrefs,
} from './smart';

describe('presupuestos', () => {
  it('estado y niveles', () => {
    expect(budgetStatus(100_000, 50_000)).toMatchObject({
      remaining: 50_000,
      overBy: 0,
      percent: 50,
      level: 'ok',
    });
    expect(budgetStatus(100_000, 80_000).level).toBe('warning');
    expect(budgetStatus(100_000, 79_999)).toMatchObject({ percent: 79, level: 'ok' });
    expect(budgetStatus(100_000, 130_000)).toMatchObject({
      remaining: 0,
      overBy: 30_000,
      percent: 130,
      level: 'over',
    });
  });

  it('avisa solo al cruzar el 80 % o el 100 %', () => {
    expect(crossedBudgetThreshold(100_000, 70_000, 85_000)).toBe(80);
    expect(crossedBudgetThreshold(100_000, 85_000, 90_000)).toBeNull();
    expect(crossedBudgetThreshold(100_000, 90_000, 100_000)).toBe(100);
    expect(crossedBudgetThreshold(100_000, 10_000, 120_000)).toBe(100);
    expect(crossedBudgetThreshold(100_000, 120_000, 130_000)).toBeNull();
  });

  it('periodo semanal de lunes a domingo y mensual', () => {
    const wed = new Date(2026, 11, 16, 15);
    expect(budgetRange('weekly', wed).start).toEqual(new Date(2026, 11, 14));
    expect(budgetRange('monthly', wed)).toEqual({
      start: new Date(2026, 11, 1),
      end: new Date(2027, 0, 1),
    });
  });
});

describe('gastos hormiga', () => {
  it('HU-51: 14 gastos pequeños que suman $ 38.000 → ~$ 1.976.000 al año', () => {
    const small = [...Array(13).fill({ amount: 2_500 }), { amount: 5_500 }];
    const summary = antSummary(
      [...small, { amount: 10_000 }, { amount: 45_000 }],
      DEFAULT_ANT_THRESHOLD,
    );
    expect(summary).toEqual({ count: 14, total: 38_000, yearly: 1_976_000 });
  });

  it('umbral configurable con valor por defecto', () => {
    expect(antThreshold(undefined)).toBe(10_000);
    expect(antThreshold(-5)).toBe(10_000);
    expect(antThreshold(15_000)).toBe(15_000);
  });

  it('aviso los domingos a las 7 p. m.', () => {
    const wed = new Date(2026, 11, 16, 12);
    expect(antNoticeTimes(wed)).toEqual([new Date(2026, 11, 20, 19), new Date(2026, 11, 27, 19)]);
    expect(antNoticeTimes(new Date(2026, 11, 20, 18))[0]).toEqual(new Date(2026, 11, 20, 19));
    expect(antNoticeTimes(new Date(2026, 11, 20, 19, 30))[0]).toEqual(new Date(2026, 11, 27, 19));
  });
});

describe('disponible hoy', () => {
  const today = new Date(2026, 11, 17, 9); // quedan 15 días contando hoy

  it('reparte lo que queda entre los días del mes', () => {
    const result = availableToday({
      totalBalance: 590_000,
      spentToday: 10_000,
      committed: 300_000,
      today,
    });
    expect(result).toMatchObject({
      base: 600_000,
      daysLeft: 15,
      dailyAllowance: 20_000,
      available: 10_000,
      overspent: 0,
    });
  });

  it('si ya te pasaste, lo dice', () => {
    const result = availableToday({
      totalBalance: 270_000,
      spentToday: 30_000,
      committed: 0,
      today,
    });
    expect(result).toMatchObject({ dailyAllowance: 20_000, available: 0, overspent: 10_000 });
  });

  it('nunca da cupo negativo', () => {
    expect(
      availableToday({ totalBalance: 50_000, spentToday: 0, committed: 900_000, today })
        .dailyAllowance,
    ).toBe(0);
  });

  it('metas: solo lo que falta aportar este mes', () => {
    expect(
      goalsCommitted([
        { monthlyPlan: 300_000, contributedThisMonth: 100_000 },
        { monthlyPlan: 50_000, contributedThisMonth: 80_000 },
      ]),
    ).toBe(200_000);
  });
});

describe('redondeo', () => {
  it('apagado por defecto y sin meta no propone nada', () => {
    expect(roundupPrefs(undefined)).toEqual({ mode: 'off', step: 1000, goalId: null });
    expect(roundupPrefs({ mode: 'auto', step: 500 }).mode).toBe('off');
  });

  it('diferencia al siguiente múltiplo', () => {
    const prefs = roundupPrefs({ mode: 'ask', step: 1000, goal_id: 'g1' });
    expect(roundupFor(4_300, prefs)).toBe(700);
    expect(roundupFor(5_000, prefs)).toBe(0);
    expect(roundupFor(4_300, { ...prefs, step: 5000 })).toBe(700);
    expect(roundupFor(4_300, { ...prefs, mode: 'off' })).toBe(0);
  });
});
