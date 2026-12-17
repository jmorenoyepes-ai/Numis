import { newId, recurringOccurrenceId } from '@numis/shared';
import { beforeEach, describe, expect, it } from 'vitest';
import { createTestDb } from '@/db/testing/node-sqlite';
import { saveQuickAdd } from '@/features/transactions/service';
import {
  budgetsRepo,
  categoriesRepo,
  goalsRepo,
  pocketsRepo,
  recurringRepo,
  RepoError,
  transactionsRepo,
  type CategoryRow,
  type PocketRow,
  type RepoContext,
} from '@/repos';
import { profilesRepo } from '@/repos/profiles';
import {
  afterExpense,
  antWeek,
  availableTodayFor,
  budgetsOverview,
  recurringList,
  runRecurring,
} from './service';

let ctx: RepoContext;
let clock: Date;
let efectivo: PocketRow;
let comida: CategoryRow;
let vivienda: CategoryRow;
let salario: CategoryRow;

const code = (fn: () => unknown) => {
  try {
    fn();
  } catch (e) {
    return e instanceof RepoError ? e.code : String(e);
  }
  return 'no error';
};
const spend = (amount: number, category = comida, at = clock) =>
  saveQuickAdd(ctx, {
    type: 'expense',
    amount,
    categoryId: category.id,
    pocketId: efectivo.id,
    occurredAt: at.toISOString(),
  }).transaction;
const setPrefs = (prefs: Record<string, unknown>) =>
  profilesRepo.updatePrefs(ctx.db, ctx.userId, prefs, clock);

beforeEach(async () => {
  clock = new Date(2026, 11, 16, 12, 0); // miércoles 16 de diciembre
  const userId = newId();
  ctx = { db: await createTestDb(), userId, now: () => clock };
  profilesRepo.saveFromServer(ctx.db, {
    id: userId,
    username: 'caro',
    display_name: 'Caro',
    avatar_color: '#B5562F',
    prefs: {},
    created_at: '2026-12-01T00:00:00.000Z',
    updated_at: '2026-12-01T00:00:00.000Z',
    server_version: 1,
  });
  efectivo = pocketsRepo.create(ctx, {
    name: 'Efectivo',
    kind: 'cash',
    icon: 'Money',
    color: '#8A5A14',
    initial_balance: 2_000_000,
  });
  comida = categoriesRepo.create(ctx, {
    name: 'Comida',
    kind: 'expense',
    icon: 'Bowl',
    color: '#9A4322',
  });
  vivienda = categoriesRepo.create(ctx, {
    name: 'Vivienda',
    kind: 'expense',
    icon: 'House',
    color: '#9A4322',
  });
  salario = categoriesRepo.create(ctx, {
    name: 'Salario',
    kind: 'income',
    icon: 'Briefcase',
    color: '#396354',
  });
});

describe('presupuestos (HU-50, RF-SMART-01)', () => {
  it('uno por categoría: volver a guardarlo lo edita', () => {
    const first = budgetsRepo.set(ctx, {
      category_id: comida.id,
      period: 'weekly',
      amount: 100_000,
    });
    const second = budgetsRepo.set(ctx, {
      category_id: comida.id,
      period: 'monthly',
      amount: 400_000,
    });
    expect(second.id).toBe(first.id);
    expect(budgetsRepo.list(ctx)).toHaveLength(1);
    expect(
      code(() => budgetsRepo.set(ctx, { category_id: salario.id, period: 'weekly', amount: 1 })),
    ).toBe('INVALID_REFERENCE');
  });

  it('progreso de la semana (lunes a domingo) y aviso al cruzar el 80 % y el 100 %', () => {
    budgetsRepo.set(ctx, { category_id: comida.id, period: 'weekly', amount: 100_000 });
    spend(50_000, comida, new Date(2026, 11, 13, 12)); // domingo anterior: no cuenta
    spend(70_000);
    expect(budgetsOverview(ctx, clock)[0]).toMatchObject({
      spent: 70_000,
      remaining: 30_000,
      percent: 70,
      level: 'ok',
    });

    const notice80 = afterExpense(ctx, spend(15_000), clock).budgetNotice;
    expect(notice80).toMatchObject({
      title: 'Vas en el 80 % de Comida',
      body: 'Te quedan $ 15.000 esta semana.',
    });
    expect(afterExpense(ctx, spend(1_000), clock).budgetNotice).toBeNull();

    const notice100 = afterExpense(ctx, spend(20_000), clock).budgetNotice;
    expect(notice100).toMatchObject({
      title: 'Te pasaste del presupuesto de Comida',
      body: 'Llevas $ 106.000 de $ 100.000 esta semana.',
    });
    expect(budgetsOverview(ctx, clock)[0]).toMatchObject({ level: 'over', overBy: 6_000 });
  });

  it('el aviso se puede apagar', () => {
    budgetsRepo.set(ctx, { category_id: comida.id, period: 'monthly', amount: 10_000 });
    setPrefs({ notifications: { budgets: false } });
    expect(afterExpense(ctx, spend(20_000), clock).budgetNotice).toBeNull();
  });
});

describe('gastos hormiga (HU-51)', () => {
  it('suma los gastos pequeños de esta semana con la proyección anual', () => {
    for (let i = 0; i < 13; i++) spend(2_500);
    spend(5_500);
    spend(10_000); // no es hormiga (menor que el umbral)
    spend(3_000, comida, new Date(2026, 11, 10, 9)); // otra semana
    expect(antWeek(ctx, clock)).toMatchObject({
      count: 14,
      total: 38_000,
      text: 'Gastos hormiga: $ 38.000 esta semana. Al año serían ~$ 1.976.000 🐜',
    });
    setPrefs({ ant_threshold: 3_000 });
    expect(antWeek(ctx, clock)).toMatchObject({ count: 13, total: 32_500, threshold: 3_000 });
  });

  it('sin gastos pequeños no hay texto', () => {
    expect(antWeek(ctx, clock).text).toBeNull();
  });
});

describe('disponible hoy (HU-52)', () => {
  it('descuenta los recurrentes que faltan y lo que piden las metas', () => {
    clock = new Date(2026, 11, 17, 9); // quedan 15 días
    recurringRepo.create(ctx, {
      label: 'Internet',
      type: 'expense',
      amount: 100_000,
      category_id: vivienda.id,
      pocket_id: efectivo.id,
      frequency: 'monthly',
      anchor_date: '2026-11-25',
    });
    goalsRepo.create(ctx, {
      name: 'Viaje',
      target_amount: 300_000,
      deadline: '2027-01-15',
      icon: 'Airplane',
      color: '#396354',
    });
    spend(20_000);
    const result = availableTodayFor(ctx, clock);
    // base 2.000.000 · comprometido 100.000 + 150.000 (la meta vence en 30 días y quedan 15
    // del mes: la mitad de lo que le falta) · 15 días
    expect(result).toMatchObject({
      base: 2_000_000,
      committed: 250_000,
      dailyAllowance: 116_666,
      available: 96_666,
    });
    expect(result.text).toBe('Disponible hoy $ 96.666');
  });

  it('metas más grandes que el saldo: lo dice sin culpar el gasto de hoy', () => {
    clock = new Date(2026, 11, 17, 9);
    goalsRepo.create(ctx, {
      name: 'iPhone',
      target_amount: 6_200_000,
      deadline: '2027-01-16',
      icon: 'DeviceMobile',
      color: '#396354',
    });
    spend(9_700);
    const result = availableTodayFor(ctx, clock);
    // La meta pide 3.000.000 este mes (15 de sus 31 días); el día empezó con 2.000.000.
    expect(result).toMatchObject({ overspent: 0, available: 0, shortfall: 1_000_000 });
    expect(result.text).toBe('Tus metas y pagos del mes piden $ 1.000.000 más de lo que tienes');
  });

  it('si ya te pasaste, lo dice', () => {
    clock = new Date(2026, 11, 31, 9); // último día del mes
    spend(1_990_000);
    expect(availableTodayFor(ctx, clock).text).toBe('Disponible hoy $ 10.000');
    spend(20_000);
    expect(availableTodayFor(ctx, clock).text).toBe('Hoy ya te pasaste $ 10.000');
  });
});

describe('redondeo a la meta (HU-53)', () => {
  it('modo preguntar: propone la diferencia y no mueve plata', () => {
    const viaje = goalsRepo.create(ctx, {
      name: 'Viaje',
      target_amount: 1_000_000,
      icon: 'Airplane',
      color: '#396354',
    });
    setPrefs({ roundup: { mode: 'ask', step: 1000, goal_id: viaje.id } });
    const { roundup, roundupSent } = afterExpense(ctx, spend(4_300), clock);
    expect(roundup).toMatchObject({
      amount: 700,
      goalName: 'Viaje',
      text: '¿Mandamos $ 700 a Viaje?',
    });
    expect(roundupSent).toBeNull();
    expect(goalsRepo.saved(ctx, viaje.id)).toBe(0);
  });

  it('modo automático: aporta solo y queda marcado como redondeo', () => {
    const viaje = goalsRepo.create(ctx, {
      name: 'Viaje',
      target_amount: 1_000_000,
      icon: 'Airplane',
      color: '#396354',
    });
    setPrefs({ roundup: { mode: 'auto', step: 500, goal_id: viaje.id } });
    const { roundupSent } = afterExpense(ctx, spend(4_300), clock);
    expect(roundupSent).toMatchObject({ type: 'goal_deposit', amount: 200, source: 'roundup' });
    expect(goalsRepo.saved(ctx, viaje.id)).toBe(200);
    expect(afterExpense(ctx, spend(5_000), clock).roundupSent).toBeNull(); // ya es redondo
  });

  it('el automático avisa en el mismo mensaje y nunca pasa la meta (RF-GOAL-08)', () => {
    const tenis = goalsRepo.create(ctx, {
      name: 'Tenis',
      target_amount: 1_000,
      icon: 'Sneaker',
      color: '#396354',
    });
    setPrefs({ roundup: { mode: 'auto', step: 1000, goal_id: tenis.id } });
    expect(afterExpense(ctx, spend(4_300), clock)).toMatchObject({
      roundupSentText: '$ 700 a Tenis',
    });
    // le faltan 300: manda 300 aunque el redondeo diera 800
    expect(afterExpense(ctx, spend(4_200), clock).roundupSent).toMatchObject({ amount: 300 });
    expect(goalsRepo.saved(ctx, tenis.id)).toBe(1_000);
    // cumplida: ya no manda nada
    expect(afterExpense(ctx, spend(4_300), clock).roundupSent).toBeNull();
  });

  it('apagado o con la meta archivada no hace nada', () => {
    expect(afterExpense(ctx, spend(4_300), clock).roundup).toBeNull();
    const viaje = goalsRepo.create(ctx, {
      name: 'Viaje',
      target_amount: 1_000_000,
      icon: 'Airplane',
      color: '#396354',
    });
    setPrefs({ roundup: { mode: 'ask', step: 1000, goal_id: viaje.id } });
    goalsRepo.archive(ctx, viaje.id);
    expect(afterExpense(ctx, spend(4_300), clock).roundup).toBeNull();
  });
});

describe('recurrentes (HU-54, RF-SMART-05, 06)', () => {
  const arriendo = (overrides: Partial<Parameters<typeof recurringRepo.create>[1]> = {}) =>
    recurringRepo.create(ctx, {
      label: 'Arriendo',
      type: 'expense',
      amount: 800_000,
      category_id: vivienda.id,
      pocket_id: efectivo.id,
      frequency: 'monthly',
      anchor_date: '2026-12-05',
      ...overrides,
    });
  const rentMovements = () => transactionsRepo.list(ctx, { categoryId: vivienda.id, limit: 100 });

  it('HU-54: abro la app el 7 → exactamente un arriendo del 5, aunque corra varias veces', () => {
    clock = new Date(2026, 11, 7, 8);
    const rule = arriendo();
    expect(runRecurring(ctx, clock)).toEqual({ created: 1, pending: 0 });
    expect(runRecurring(ctx, clock)).toEqual({ created: 0, pending: 0 });
    const [tx] = rentMovements();
    expect(rentMovements()).toHaveLength(1);
    expect(tx).toMatchObject({
      id: recurringOccurrenceId(rule.id, '2026-12-05'),
      amount: 800_000,
      source: 'recurring',
      recurring_rule_id: rule.id,
      note: 'Arriendo',
      sync_status: 'pending',
    });
    expect(new Date(tx?.occurred_at ?? '').getDate()).toBe(5);
    expect(tx?.updated_at).toBe(tx?.occurred_at); // fecha programada: un borrado en otro celular gana
  });

  it('si lo borro no vuelve a aparecer', () => {
    clock = new Date(2026, 11, 7, 8);
    arriendo();
    runRecurring(ctx, clock);
    transactionsRepo.remove(ctx, rentMovements()[0]?.id ?? '');
    expect(runRecurring(ctx, clock).created).toBe(0);
    expect(rentMovements()).toHaveLength(0);
  });

  it('pausado no genera; al reanudar no cobra lo de la pausa', () => {
    clock = new Date(2026, 9, 6, 8);
    const rule = arriendo({ anchor_date: '2026-10-05' });
    runRecurring(ctx, clock); // octubre
    recurringRepo.pause(ctx, rule.id);
    clock = new Date(2026, 11, 7, 8);
    expect(runRecurring(ctx, clock).created).toBe(0);
    expect(recurringList(ctx, clock)[0]).toMatchObject({ paused: true, next: null });
    recurringRepo.resume(ctx, rule.id);
    expect(runRecurring(ctx, clock).created).toBe(0); // ni noviembre ni el 5 de diciembre
    expect(recurringList(ctx, clock)[0]).toMatchObject({ paused: false, next: '2027-01-05' });
    expect(rentMovements()).toHaveLength(1);
  });

  it('cambiar el día aplica desde la próxima fecha', () => {
    clock = new Date(2026, 11, 7, 8);
    const rule = arriendo({ anchor_date: '2026-10-05' });
    runRecurring(ctx, clock);
    const edited = recurringRepo.update(ctx, rule.id, {
      anchor_date: '2026-10-10',
      amount: 850_000,
    });
    expect(edited.anchor_date).toBe('2026-12-10');
    expect(runRecurring(ctx, clock).created).toBe(0);
    clock = new Date(2026, 11, 10, 8);
    expect(runRecurring(ctx, clock).created).toBe(1);
    expect(rentMovements().map((t) => t.amount)).toEqual([850_000, 800_000, 800_000, 800_000]);
  });

  it('"por confirmar": queda pendiente hasta que lo apruebo o lo descarto', () => {
    clock = new Date(2026, 11, 7, 8);
    const agua = arriendo({
      label: 'Agua',
      amount: 60_000,
      auto_confirm: false,
      anchor_date: '2026-11-03',
    });
    expect(runRecurring(ctx, clock)).toEqual({ created: 0, pending: 2 });
    expect(runRecurring(ctx, clock)).toEqual({ created: 0, pending: 0 });
    const [nov, dec] = recurringRepo.pending(ctx);
    expect(nov).toMatchObject({ scheduled_for: '2026-11-03', rule: { id: agua.id } });

    expect(recurringRepo.confirm(ctx, nov?.id ?? '', 64_500)).toMatchObject({
      amount: 64_500,
      source: 'recurring',
    });
    recurringRepo.dismiss(ctx, dec?.id ?? '');
    expect(recurringRepo.pending(ctx)).toHaveLength(0);
    expect(rentMovements()).toHaveLength(1); // el descartado queda borrado, para que ningún celular lo cree
    expect(runRecurring(ctx, clock)).toEqual({ created: 0, pending: 0 });
  });

  it('valida la categoría y el bolsillo', () => {
    expect(code(() => arriendo({ category_id: salario.id }))).toBe('INVALID_REFERENCE');
    expect(code(() => arriendo({ pocket_id: newId() }))).toBe('INVALID_REFERENCE');
  });
});
