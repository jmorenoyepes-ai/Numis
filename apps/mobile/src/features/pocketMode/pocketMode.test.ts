import { newId } from '@numis/shared';
import { beforeEach, describe, expect, it } from 'vitest';
import { createTestDb } from '@/db/testing/node-sqlite';
import { categoriesRepo, goalsRepo, pocketsRepo, quickTemplatesRepo, transactionsRepo, type RepoContext } from '@/repos';
import { deviceSettingsRepo } from '@/repos/deviceSettings';
import { entryHref, entryTarget, parseEntry, pocketModeOptions, registerFavoriteInPocketMode, savePocketMode } from './service';

let ctx: RepoContext;

beforeEach(async () => {
  ctx = { db: await createTestDb(), userId: newId(), now: () => new Date(2026, 11, 16, 7) };
});

describe('modo bolsillo (HU-42, RF-LOCK-06)', () => {
  it('locked + pocket mode on → register without unlocking; off → unlock first', () => {
    expect(entryTarget('locked', true)).toBe('pocket-mode');
    expect(entryTarget('locked', false)).toBe('unlock-first');
    expect(entryTarget('unlocked', true)).toBe('quick-add');
    expect(entryTarget('no-device-lock', false)).toBe('quick-add');
    expect(entryTarget('setup', true)).toBe('unlock-first');
  });

  it('is on by default and can be turned off on this phone; hide amounts is off by default', () => {
    expect(deviceSettingsRepo.pocketModeEnabled(ctx.db)).toBe(true);
    deviceSettingsRepo.setPocketModeEnabled(ctx.db, false);
    expect(deviceSettingsRepo.pocketModeEnabled(ctx.db)).toBe(false);
    expect(deviceSettingsRepo.hideAmounts(ctx.db)).toBe(false);
    deviceSettingsRepo.setHideAmounts(ctx.db, true);
    expect(deviceSettingsRepo.hideAmounts(ctx.db)).toBe(true);
  });

  it('keeps a profile photo per user on this phone (RF-SET-02)', () => {
    expect(deviceSettingsRepo.profilePhoto(ctx.db, ctx.userId)).toBeNull();
    deviceSettingsRepo.setProfilePhoto(ctx.db, ctx.userId, 'file:///docs/perfil-1.jpg');
    expect(deviceSettingsRepo.profilePhoto(ctx.db, ctx.userId)).toBe('file:///docs/perfil-1.jpg');
    expect(deviceSettingsRepo.profilePhoto(ctx.db, 'otra-persona')).toBeNull();
    deviceSettingsRepo.setProfilePhoto(ctx.db, ctx.userId, null);
    expect(deviceSettingsRepo.profilePhoto(ctx.db, ctx.userId)).toBeNull();
  });

  it('routes and params go and come back', () => {
    expect(parseEntry({ type: 'income' })).toEqual({ kind: 'new', type: 'income' });
    expect(parseEntry({ favorite: ['abc'] })).toEqual({ kind: 'favorite', id: 'abc' });
    expect(parseEntry({ type: 'transfer' })).toBeNull();
    expect(entryHref({ kind: 'new', type: 'expense' })).toBe('/bolsillo/registro?type=expense');
  });

  it('shows names and favorite prices, but no balance, history or goal', () => {
    const nequi = pocketsRepo.create(ctx, { name: 'Nequi', kind: 'digital_wallet', icon: 'Wallet', color: '#396354', initial_balance: 987_654 });
    const comida = categoriesRepo.create(ctx, { name: 'Comida', kind: 'expense', icon: 'ForkKnife', color: '#B5562F' });
    transactionsRepo.create(ctx, { type: 'expense', amount: 45_678, pocket_id: nequi.id, category_id: comida.id, note: 'Almuerzo' });
    quickTemplatesRepo.create(ctx, { label: 'Almuerzo', type: 'expense', amount: 13_579, category_id: comida.id, pocket_id: nequi.id });
    goalsRepo.create(ctx, { name: 'Viaje', target_amount: 600_000, icon: 'Airplane', color: '#396354' });

    const options = pocketModeOptions(ctx, 'expense');
    expect(options.pockets).toEqual([{ id: nequi.id, name: 'Nequi', icon: 'Wallet', color: '#396354' }]);
    expect(options.categories.map((c) => c.name)).toEqual(['Comida']);
    expect(options.favorites).toEqual([expect.objectContaining({ label: 'Almuerzo', type: 'expense', amount: 13_579 })]);
    expect(pocketModeOptions(ctx, 'income').favorites).toEqual([]);
    expect(options.last).toEqual({ categoryId: comida.id, pocketId: nequi.id });
    const text = JSON.stringify(options);
    for (const amount of ['987654', '45678', '600000', 'Viaje']) expect(text).not.toContain(amount);
  });

  it('saves with source pocket_mode, also from a favorite', () => {
    const nequi = pocketsRepo.create(ctx, { name: 'Nequi', kind: 'digital_wallet', icon: 'Wallet', color: '#396354' });
    const comida = categoriesRepo.create(ctx, { name: 'Comida', kind: 'expense', icon: 'ForkKnife', color: '#B5562F' });
    const typed = savePocketMode(ctx, { type: 'expense', amount: 5_000, categoryId: comida.id, pocketId: nequi.id });
    expect(typed.transaction.source).toBe('pocket_mode');
    expect(typed.message).toBe('Listo: −$ 5.000 en Comida');
    const fav = quickTemplatesRepo.create(ctx, { label: 'Empanada', type: 'expense', amount: 3_000, category_id: comida.id, pocket_id: nequi.id });
    expect(registerFavoriteInPocketMode(ctx, fav.id).transaction).toMatchObject({ source: 'pocket_mode', note: 'Empanada' });
  });
});
