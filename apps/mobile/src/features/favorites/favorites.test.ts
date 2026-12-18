import { newId } from '@numis/shared';
import { beforeEach, describe, expect, it } from 'vitest';
import { createTestDb } from '@/db/testing/node-sqlite';
import { deepLink, quickActionItems, widgetState } from '@/features/shortcuts/service';
import {
  categoriesRepo,
  pocketsRepo,
  quickTemplatesRepo,
  RepoError,
  transactionsRepo,
  type CategoryRow,
  type PocketRow,
  type RepoContext,
} from '@/repos';
import { favoritesList, registerFavorite } from './service';

let ctx: RepoContext;
let clock: Date;
let efectivo: PocketRow;
let transporte: CategoryRow;
let salario: CategoryRow;
const code = (fn: () => unknown) => {
  try {
    fn();
  } catch (e) {
    return e instanceof RepoError ? e.code : String(e);
  }
  return 'no error';
};
const pasaje = () =>
  quickTemplatesRepo.create(ctx, { label: 'Pasaje', type: 'expense', amount: 3_200, category_id: transporte.id, pocket_id: efectivo.id });

beforeEach(async () => {
  clock = new Date(2026, 11, 16, 7, 0);
  ctx = { db: await createTestDb(), userId: newId(), now: () => clock };
  efectivo = pocketsRepo.create(ctx, { name: 'Efectivo', kind: 'cash', icon: 'Money', color: '#8A5A14', initial_balance: 20_000 });
  transporte = categoriesRepo.create(ctx, { name: 'Transporte', kind: 'expense', icon: 'Bus', color: '#9A4322' });
  salario = categoriesRepo.create(ctx, { name: 'Salario', kind: 'income', icon: 'Briefcase', color: '#396354' });
});

describe('favoritos (HU-40, RF-FAST-01)', () => {
  it('"Pasaje $ 3.200" registers the expense with one tap, and it can be undone', () => {
    const fav = pasaje();
    expect(fav).toMatchObject({ sort_order: 0, sync_status: 'pending' });
    const { transaction, message } = registerFavorite(ctx, fav.id);
    expect(message).toBe('Listo: −$ 3.200 en Transporte');
    expect(transaction).toMatchObject({ type: 'expense', amount: 3_200, note: 'Pasaje', source: 'quick_template' });
    expect(transactionsRepo.balances(ctx).byPocket.get(efectivo.id)).toBe(16_800);
    transactionsRepo.remove(ctx, transaction.id);
    expect(transactionsRepo.balances(ctx).byPocket.get(efectivo.id)).toBe(20_000);
  });

  it('checks the category kind, the pocket and repeated names', () => {
    const base = { label: 'Quincena', type: 'expense' as const, amount: 1_000, category_id: salario.id, pocket_id: efectivo.id };
    expect(code(() => quickTemplatesRepo.create(ctx, base))).toBe('INVALID_REFERENCE');
    expect(code(() => quickTemplatesRepo.create(ctx, { ...base, type: 'income', pocket_id: newId() }))).toBe('INVALID_REFERENCE');
    pasaje();
    expect(code(() => pasaje())).toBe('DUPLICATE_NAME');
    expect(code(() => quickTemplatesRepo.create(ctx, { ...base, type: 'income', amount: 0 }))).not.toBe('no error');
  });

  it('keeps the user order and reorders marking only what moved', () => {
    const a = pasaje();
    const b = quickTemplatesRepo.create(ctx, { label: 'Tinto', type: 'expense', amount: 2_000, category_id: transporte.id, pocket_id: efectivo.id });
    const c = quickTemplatesRepo.create(ctx, { label: 'Quincena', type: 'income', amount: 900_000, category_id: salario.id, pocket_id: efectivo.id });
    quickTemplatesRepo.reorder(ctx, [c.id, a.id, b.id]);
    expect(quickTemplatesRepo.list(ctx).map((t) => t.label)).toEqual(['Quincena', 'Pasaje', 'Tinto']);
    expect(quickTemplatesRepo.get(ctx, c.id)?.local_version).toBe(2);
  });

  it('a favorite whose category was archived is not usable until edited', () => {
    const fav = pasaje();
    categoriesRepo.archive(ctx, transporte.id);
    expect(favoritesList(ctx)[0]).toMatchObject({ usable: false, category: { name: 'Transporte' }, pocketName: 'Efectivo' });
    expect(code(() => registerFavorite(ctx, fav.id))).toBe('INVALID_REFERENCE');
    quickTemplatesRepo.remove(ctx, fav.id);
    expect(favoritesList(ctx)).toEqual([]);
  });
});

describe('acciones rápidas y widget (HU-41, HU-43)', () => {
  it('the icon shows "Nuevo gasto", "Nuevo ingreso" and "Registrar por voz" and the first usable favorite', () => {
    const a = pasaje();
    quickTemplatesRepo.create(ctx, { label: 'Tinto', type: 'expense', amount: 2_000, category_id: transporte.id, pocket_id: efectivo.id });
    quickTemplatesRepo.create(ctx, { label: 'Quincena', type: 'income', amount: 900_000, category_id: salario.id, pocket_id: efectivo.id });
    expect(quickActionItems(favoritesList(ctx))).toEqual([
      { id: 'new-expense', title: 'Nuevo gasto', href: '/bolsillo/registro?type=expense' },
      { id: 'new-income', title: 'Nuevo ingreso', href: '/bolsillo/registro?type=income' },
      { id: 'voice', title: 'Registrar por voz', href: '/bolsillo/voz?from=shortcut' },
      { id: `favorite:${a.id}`, title: 'Pasaje', href: `/bolsillo/registro?favorite=${a.id}` },
    ]);
  });

  it('the widget has the two buttons, the first favorite and the long voice button, without any amount', () => {
    for (const label of ['A', 'B', 'C', 'D', 'E']) {
      quickTemplatesRepo.create(ctx, { label, type: 'expense', amount: 1_000, category_id: transporte.id, pocket_id: efectivo.id });
    }
    const state = widgetState(favoritesList(ctx));
    expect(state.buttons.map((b) => b.title)).toEqual(['Gasto', 'Ingreso']);
    expect(state.favorites.map((f) => f.title)).toEqual(['A']);
    expect(state.voice.title).toBe('Registrar por voz');
    expect(JSON.stringify(state)).not.toMatch(/\$|1000|1\.000/);
  });

  it('each widget button opens the pocket mode route through the numis:// link', () => {
    const fav = quickTemplatesRepo.create(ctx, { label: 'Bus', type: 'expense', amount: 3_200, category_id: transporte.id, pocket_id: efectivo.id });
    const state = widgetState(favoritesList(ctx));
    expect(state.buttons.map((b) => deepLink(b.href))).toEqual([
      'numis://bolsillo/registro?type=expense',
      'numis://bolsillo/registro?type=income',
    ]);
    expect(deepLink(state.favorites[0]!.href)).toBe(`numis://bolsillo/registro?favorite=${fav.id}`);
    expect(deepLink(state.voice.href)).toBe('numis://bolsillo/voz?from=widget');
    // before the app opened once: only Gasto and Ingreso
    expect(widgetState([]).favorites).toEqual([]);
  });
});
