import { newId } from '@numis/shared';
import { beforeEach, describe, expect, it } from 'vitest';
import { createTestDb } from '@/db/testing/node-sqlite';
import {
  categoriesRepo,
  pocketsRepo,
  transactionsRepo,
  type CategoryRow,
  type PocketRow,
  type RepoContext,
} from '@/repos';
import { comparisonText, reportFor } from './service';

let ctx: RepoContext;
let nequi: PocketRow;
let comida: CategoryRow;
let transporte: CategoryRow;
// Wednesday 16 Dec 2026, 18:00 local
const today = new Date(2026, 11, 16, 18);
const at = (d: number, h = 12) => new Date(2026, 11, d, h).toISOString();

beforeEach(async () => {
  ctx = { db: await createTestDb(), userId: newId(), now: () => today };
  nequi = pocketsRepo.create(ctx, {
    name: 'Nequi',
    kind: 'digital_wallet',
    icon: 'Wallet',
    color: '#396354',
    initial_balance: 500_000,
  });
  comida = categoriesRepo.create(ctx, {
    name: 'Comida',
    kind: 'expense',
    icon: 'ForkKnife',
    color: '#B5562F',
  });
  transporte = categoriesRepo.create(ctx, {
    name: 'Transporte',
    kind: 'expense',
    icon: 'Bus',
    color: '#9A4322',
  });
});

const spend = (amount: number, occurred_at: string, category = comida) =>
  transactionsRepo.create(ctx, {
    type: 'expense',
    amount,
    pocket_id: nequi.id,
    category_id: category.id,
    occurred_at,
  });

describe('reportFor (HU-30, HU-31) from SQLite', () => {
  it('shows the week with names and colors for the donut and the comparison sentence', () => {
    spend(40_000, at(14));
    spend(20_000, at(15), transporte);
    spend(30_000, at(7)); // last Monday
    spend(10_000, at(11)); // last Friday: after the compared stretch
    const efectivo = pocketsRepo.create(ctx, {
      name: 'Efectivo',
      kind: 'cash',
      icon: 'Money',
      color: '#8A5A14',
    });
    transactionsRepo.transfer(ctx, {
      fromPocketId: nequi.id,
      toPocketId: efectivo.id,
      amount: 50_000,
      occurred_at: at(15),
    });

    const r = reportFor(ctx, { period: 'week', date: today }, today);
    expect(r).toMatchObject({
      expense: 60_000,
      income: 0,
      count: 2,
      daysCounted: 3,
      dailyAverage: { expense: 20_000 },
    });
    expect(r.byCategory).toEqual([
      {
        categoryId: comida.id,
        amount: 40_000,
        percent: 67,
        category: { id: comida.id, name: 'Comida', icon: 'ForkKnife', color: '#B5562F' },
      },
      {
        categoryId: transporte.id,
        amount: 20_000,
        percent: 33,
        category: { id: transporte.id, name: 'Transporte', icon: 'Bus', color: '#9A4322' },
      },
    ]);
    expect(r.comparison.previous.expense).toBe(30_000);
    expect(r.comparisonText).toBe('Gastaste 100 % más que a esta altura de la semana pasada');
  });

  it('the previous week (swipe right) is complete and compared with the whole week before', () => {
    spend(112_000, at(10));
    spend(100_000, at(2));
    const r = reportFor(ctx, { period: 'week', date: new Date(2026, 11, 9) }, today);
    expect(r.daysCounted).toBe(7);
    expect(r.comparisonText).toBe('Gastaste 12 % más que la semana pasada');
  });

  it('deleted movements are left out', () => {
    const tx = spend(9_000, at(16));
    transactionsRepo.remove(ctx, tx.id);
    expect(reportFor(ctx, { period: 'day', date: today }, today).expense).toBe(0);
  });
});

describe('comparisonText (RF-REP-05)', () => {
  const totals = { income: 0, expense: 0, net: 0 };
  const cmp = (expenseChange: number | null, partial = false) => ({
    current: totals,
    previous: totals,
    expenseChange,
    incomeChange: null,
    partial,
  });
  it('says more, less, the same, or nothing', () => {
    expect(comparisonText('week', cmp(12))).toBe('Gastaste 12 % más que la semana pasada');
    expect(comparisonText('month', cmp(-25))).toBe('Gastaste 25 % menos que el mes pasado');
    expect(comparisonText('day', cmp(0))).toBe('Gastaste lo mismo que ayer');
    expect(comparisonText('week', cmp(null))).toBeNull();
  });

  it('break-ui: a huge jump is said in words, not as 830619960 %', () => {
    expect(comparisonText('month', cmp(830_619_960))).toBe(
      'Gastaste más de 10 veces lo que gastaste el mes pasado',
    );
    expect(comparisonText('week', cmp(999))).toBe('Gastaste 999 % más que la semana pasada');
  });
});
