import { newId } from '@numis/shared';
import { beforeEach, describe, expect, it } from 'vitest';
import { createTestDb } from '@/db/testing/node-sqlite';
import { deviceSettingsRepo } from '@/repos/deviceSettings';
import {
  categoriesRepo,
  pocketsRepo,
  RepoError,
  setupRepo,
  SUGGESTED_CATEGORIES,
  transactionsRepo,
  type CategoryRow,
  type PocketRow,
  type RepoContext,
} from '@/repos';
import { homeSummary, movementsByDay, quickAddDefaults, removeMovement, saveQuickAdd, saveTransfer, voiceDraft } from './service';

let ctx: RepoContext;
let clock: Date;
let efectivo: PocketRow;
const cat = (name: string): CategoryRow => {
  const found = categoriesRepo.list(ctx).find((c) => c.name === name);
  if (!found) throw new Error(`no category ${name}`);
  return found;
};
/** Registers an expense a few minutes later each time (so the order is clear). */
const spend = (amount: number, category: string, note: string | null = null, pocketId = efectivo.id) => {
  clock = new Date(clock.getTime() + 60_000);
  return saveQuickAdd(ctx, { type: 'expense', amount, categoryId: cat(category).id, pocketId, note });
};

beforeEach(async () => {
  clock = new Date(2026, 11, 15, 10, 0); // 15 dic 2026, 10:00 local
  ctx = { db: await createTestDb(), userId: newId(), now: () => clock };
  ({ pocket: efectivo } = setupRepo.finish(ctx, { categories: SUGGESTED_CATEGORIES, cash: 50_000 }));
});

describe('onboarding (HU-05, HU-06, RF-POCKET-02)', () => {
  it('creates "Efectivo" with the cash typed and the checked categories', async () => {
    const fresh: RepoContext = { db: await createTestDb(), userId: newId() };
    expect(setupRepo.needsSetup(fresh)).toBe(false);
    deviceSettingsRepo.setNeedsOnboarding(fresh.db, true); // what signUp does
    expect(setupRepo.needsSetup(fresh)).toBe(true);
    const chosen = SUGGESTED_CATEGORIES.filter((c) => c.key !== 'ropa');
    const { pocket } = setupRepo.finish(fresh, { categories: [...chosen, { kind: 'expense', name: 'Mascotas', icon: 'Dog', color: '#4D5D30' }] });
    expect(pocket).toMatchObject({ name: 'Efectivo', kind: 'cash', initial_balance: 0 });
    expect(categoriesRepo.list(fresh, { kind: 'expense' }).map((c) => c.name)).toContain('Mascotas');
    expect(categoriesRepo.list(fresh).some((c) => c.name === 'Ropa')).toBe(false);
    expect(setupRepo.needsSetup(fresh)).toBe(false);
  });

  it('"Otros" and "Otros ingresos" always exist, even unchecked, and can be renamed', async () => {
    const fresh: RepoContext = { db: await createTestDb(), userId: newId() };
    setupRepo.finish(fresh, { categories: SUGGESTED_CATEGORIES.filter((c) => c.key === 'comida') });
    expect(categoriesRepo.list(fresh, { kind: 'expense' }).map((c) => c.name)).toEqual(expect.arrayContaining(['Comida', 'Otros']));
    expect(categoriesRepo.list(fresh, { kind: 'income' }).map((c) => c.name)).toEqual(['Otros ingresos']);
    const otros = categoriesRepo.list(fresh, { kind: 'expense' }).find((c) => c.name === 'Otros');
    expect(categoriesRepo.update(fresh, otros!.id, { name: 'Varios' }).name).toBe('Varios');
  });

  it('running it again (app closed halfway) does not duplicate anything', () => {
    setupRepo.finish(ctx, { categories: SUGGESTED_CATEGORIES, cash: 80_000 });
    expect(pocketsRepo.list(ctx)).toHaveLength(1);
    expect(categoriesRepo.list(ctx)).toHaveLength(SUGGESTED_CATEGORIES.length);
    expect(pocketsRepo.get(ctx, efectivo.id)?.initial_balance).toBe(80_000);
  });

  it('every suggested category is valid and names do not repeat within a kind', () => {
    const keys = SUGGESTED_CATEGORIES.map((c) => `${c.kind}:${c.name}`);
    expect(new Set(keys).size).toBe(keys.length);
    expect(SUGGESTED_CATEGORIES.every((c) => /^#[0-9A-F]{6}$/i.test(c.color))).toBe(true);
  });
});

describe('quick add (HU-10, HU-11, RF-TX-03)', () => {
  it('saves offline and returns the toast text with the sign', () => {
    const { transaction, message } = spend(3_200, 'Transporte');
    expect(transaction).toMatchObject({ type: 'expense', amount: 3_200, sync_status: 'pending' });
    expect(message).toBe('Listo: −$ 3.200 en Transporte');
    const income = saveQuickAdd(ctx, { type: 'income', amount: 1_500_000, categoryId: cat('Salario').id, pocketId: efectivo.id });
    expect(income.message).toBe('Listo: +$ 1.500.000 en Salario');
  });

  it('preselects the last category and pocket used, and ranks the 6 chips by use', () => {
    const nequi = pocketsRepo.create(ctx, { name: 'Nequi', kind: 'digital_wallet', icon: 'Wallet', color: '#396354' });
    spend(2_000, 'Comida');
    spend(2_000, 'Comida');
    spend(3_200, 'Transporte');
    spend(5_000, 'Antojos', null, nequi.id);
    const d = quickAddDefaults(ctx, 'expense');
    expect(d.last).toEqual({ categoryId: cat('Antojos').id, pocketId: nequi.id });
    expect(d.topCategories.map((c) => c.name).slice(0, 3)).toEqual(['Comida', 'Antojos', 'Transporte']);
    expect(d.topCategories).toHaveLength(6);
  });

  it('with no movements yet, it still preselects something usable', () => {
    const d = quickAddDefaults(ctx, 'income');
    expect(d.last.pocketId).toBe(efectivo.id);
    expect(d.last.categoryId).toBe(d.topCategories[0]?.id);
    expect(d.topCategories.every((c) => c.kind === 'income')).toBe(true);
  });

  it('skips an archived category when preselecting', () => {
    spend(2_000, 'Comida');
    spend(3_200, 'Transporte');
    categoriesRepo.archive(ctx, cat('Transporte').id);
    expect(quickAddDefaults(ctx, 'expense').last.categoryId).toBe(cat('Comida').id);
  });

  it('"Deshacer" puts the balance back as it was', () => {
    const before = homeSummary(ctx, clock).total;
    const { transaction } = spend(3_200, 'Transporte');
    expect(homeSummary(ctx, clock).total).toBe(before - 3_200);
    transactionsRepo.remove(ctx, transaction.id); // what useQuickAdd().undo does
    expect(movementsByDay(ctx)).toHaveLength(0);
    expect(homeSummary(ctx, clock).total).toBe(before);
  });
});

describe('movements list (HU-12, RF-TX-07)', () => {
  it('searches the description ignoring case, taking % and _ literally', () => {
    spend(2_500, 'Comida', 'Empanada de pipián');
    spend(3_000, 'Comida', 'Almuerzo');
    spend(1_000, 'Antojos', '100% cacao');
    const found = (search: string) => transactionsRepo.list(ctx, { search }).map((t) => t.note);
    expect(found('empanada')).toEqual(['Empanada de pipián']);
    expect(found('%')).toEqual(['100% cacao']);
    expect(found('_')).toEqual([]);
    expect(found('   ')).toHaveLength(3);
  });

  it('filters by type, category, pocket (incoming transfers too) and dates', () => {
    const nequi = pocketsRepo.create(ctx, { name: 'Nequi', kind: 'digital_wallet', icon: 'Wallet', color: '#396354' });
    spend(2_000, 'Comida');
    spend(3_200, 'Transporte');
    saveTransfer(ctx, { fromPocketId: efectivo.id, toPocketId: nequi.id, amount: 20_000 });
    expect(transactionsRepo.list(ctx, { categoryId: cat('Comida').id })).toHaveLength(1);
    expect(transactionsRepo.list(ctx, { types: ['transfer'] })).toHaveLength(1);
    expect(transactionsRepo.list(ctx, { pocketId: nequi.id }).map((t) => t.type)).toEqual(['transfer']);
    const tomorrow = new Date(2026, 11, 16).toISOString();
    expect(transactionsRepo.list(ctx, { from: tomorrow })).toHaveLength(0);
  });

  it('groups by day with daily totals and pages with limit/offset', () => {
    spend(2_000, 'Comida');
    clock = new Date(2026, 11, 14, 20, 0);
    spend(5_000, 'Antojos');
    const days = movementsByDay(ctx);
    expect(days.map((d) => [d.day, d.expense])).toEqual([
      ['2026-12-15', 2_000],
      ['2026-12-14', 5_000],
    ]);
    expect(transactionsRepo.list(ctx, { limit: 1, offset: 1 }).map((t) => t.amount)).toEqual([5_000]);
  });

  it('handles 500 movements', () => {
    for (let i = 0; i < 500; i++) spend(1_000 + i, i % 2 ? 'Comida' : 'Transporte');
    const days = movementsByDay(ctx);
    expect(days.reduce((n, d) => n + d.items.length, 0)).toBe(500);
  });
});

describe('edit and delete (HU-13)', () => {
  it('edits any field and validates the category kind', () => {
    const { transaction } = spend(3_200, 'Transporte');
    const edited = transactionsRepo.update(ctx, transaction.id, { amount: 3_500, category_id: cat('Comida').id, note: 'Bus + tinto' });
    expect(edited).toMatchObject({ amount: 3_500, note: 'Bus + tinto', local_version: 2 });
    expect(() => transactionsRepo.update(ctx, transaction.id, { category_id: cat('Salario').id })).toThrow(RepoError);
  });

  it('deleting hides the movement and the undo brings it back', () => {
    const { transaction } = spend(3_200, 'Transporte');
    const { undo } = removeMovement(ctx, transaction.id);
    expect(movementsByDay(ctx)).toHaveLength(0);
    undo();
    expect(movementsByDay(ctx)[0]?.items[0]?.id).toBe(transaction.id);
  });
});

describe('pockets and transfers (HU-14, HU-16)', () => {
  it('HU-14: $ 20.000 from Efectivo to Nequi leaves 30.000 and 20.000, month totals unchanged', () => {
    const nequi = pocketsRepo.create(ctx, { name: 'Nequi', kind: 'digital_wallet', icon: 'Wallet', color: '#396354' });
    const before = homeSummary(ctx, clock);
    const { message } = saveTransfer(ctx, { fromPocketId: efectivo.id, toPocketId: nequi.id, amount: 20_000 });
    const after = homeSummary(ctx, clock);
    expect(message).toBe('Listo: $ 20.000 de Efectivo a Nequi');
    expect(after.pockets.map((p) => [p.name, p.balance])).toEqual([
      ['Efectivo', 30_000],
      ['Nequi', 20_000],
    ]);
    expect(after.total).toBe(50_000);
    expect(after.month).toEqual(before.month);
  });

  it('a transfer needs two different pockets', () => {
    expect(() => saveTransfer(ctx, { fromPocketId: efectivo.id, toPocketId: efectivo.id, amount: 1_000 })).toThrow(
      'Elige dos bolsillos distintos',
    );
  });

  it('HU-16: Home shows the total, each pocket and the last 5 movements', () => {
    for (let i = 1; i <= 7; i++) spend(i * 1_000, 'Comida');
    const home = homeSummary(ctx, clock);
    expect(home.recent.map((t) => t.amount)).toEqual([7_000, 6_000, 5_000, 4_000, 3_000]);
    expect(home.total).toBe(50_000 - 28_000);
    expect(home.month).toEqual({ income: 0, expense: 28_000, net: -28_000 });
  });
});

describe('registro por voz (HU-80, RF-FAST-06)', () => {
  it('propone monto, categoría del usuario, bolsillo y nota, sin guardar nada', () => {
    const draft = voiceDraft(ctx, 'Gasté 5 mil en empanadas');
    expect(draft).toEqual({
      type: 'expense',
      amount: 5_000,
      categoryId: cat('Comida').id,
      categoryHeard: true,
      pocketId: efectivo.id,
      note: 'Empanadas',
      heard: 'Gasté 5 mil en empanadas',
    });
    expect(transactionsRepo.list(ctx)).toHaveLength(0);
  });

  it('ingresos con categorías de ingreso del onboarding', () => {
    expect(voiceDraft(ctx, 'me pagaron un palo de la quincena')).toMatchObject({
      type: 'income',
      amount: 1_000_000,
      categoryId: cat('Salario').id,
    });
  });

  it('sin categoría reconocida usa la última que usaste', () => {
    spend(3_000, 'Transporte');
    expect(voiceDraft(ctx, 'gasté 4 mil').categoryId).toBe(cat('Transporte').id);
  });
});
