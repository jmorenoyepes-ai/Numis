import { describe, expect, it } from 'vitest';
import { pocketBalances, totalBalance, type BalancePocket, type BalanceTransaction } from './balances';

const pocket = (id: string, extra: Partial<BalancePocket> = {}): BalancePocket => ({
  id,
  initial_balance: 0,
  include_in_total: true,
  archived_at: null,
  deleted_at: null,
  ...extra,
});

const tx = (extra: Partial<BalanceTransaction> & Pick<BalanceTransaction, 'type' | 'amount'>): BalanceTransaction => ({
  pocket_id: 'nequi',
  to_pocket_id: null,
  deleted_at: null,
  ...extra,
});

describe('pocketBalances (docs/05 › Saldo de un bolsillo)', () => {
  it('starts from the initial balance and applies each movement type', () => {
    const pockets = [pocket('nequi', { initial_balance: 100_000 }), pocket('efectivo')];
    const balances = pocketBalances(pockets, [
      tx({ type: 'income', amount: 50_000 }),
      tx({ type: 'expense', amount: 3_200 }),
      tx({ type: 'transfer', amount: 20_000, to_pocket_id: 'efectivo' }),
      tx({ type: 'goal_deposit', amount: 10_000 }),
      tx({ type: 'goal_withdrawal', amount: 4_000 }),
    ]);
    expect(balances.get('nequi')).toBe(100_000 + 50_000 - 3_200 - 20_000 - 10_000 + 4_000);
    expect(balances.get('efectivo')).toBe(20_000);
  });

  it('ignores deleted movements and movements of unknown pockets', () => {
    const balances = pocketBalances(
      [pocket('nequi')],
      [tx({ type: 'expense', amount: 9_000, deleted_at: '2026-12-15T10:00:00.000Z' }), tx({ type: 'income', amount: 1, pocket_id: 'otro' })],
    );
    expect(balances.get('nequi')).toBe(0);
    expect(balances.has('otro')).toBe(false);
  });

  it('can go negative (spent more than there was)', () => {
    expect(pocketBalances([pocket('nequi')], [tx({ type: 'expense', amount: 5_000 })]).get('nequi')).toBe(-5_000);
  });
});

describe('totalBalance', () => {
  it('only adds pockets that count in the total and are not archived or deleted', () => {
    const pockets = [
      pocket('a', { initial_balance: 1_000 }),
      pocket('b', { initial_balance: 2_000, include_in_total: false }),
      pocket('c', { initial_balance: 4_000, archived_at: '2026-12-01T00:00:00.000Z' }),
      pocket('d', { initial_balance: 8_000, deleted_at: '2026-12-01T00:00:00.000Z' }),
      pocket('e', { initial_balance: 16_000 }),
    ];
    expect(totalBalance(pockets, pocketBalances(pockets, []))).toBe(17_000);
  });
});
