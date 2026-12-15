import type { TransactionType } from '../schemas/entities';

/** The pocket fields the balance needs. */
export interface BalancePocket {
  id: string;
  initial_balance: number;
  include_in_total: boolean;
  archived_at: string | null;
  deleted_at: string | null;
}

/** The transaction fields the balance needs. */
export interface BalanceTransaction {
  type: TransactionType;
  amount: number;
  pocket_id: string;
  to_pocket_id: string | null;
  deleted_at: string | null;
}

/**
 * Balance of every pocket (docs/05 › Saldo de un bolsillo). Deleted movements don't count.
 * Balances are always computed, never stored (CLAUDE.md, regla 6).
 */
export function pocketBalances(
  pockets: readonly BalancePocket[],
  transactions: readonly BalanceTransaction[],
): Map<string, number> {
  const balances = new Map(pockets.map((p) => [p.id, p.initial_balance]));
  const add = (pocketId: string | null, delta: number) => {
    if (pocketId !== null && balances.has(pocketId)) balances.set(pocketId, (balances.get(pocketId) ?? 0) + delta);
  };

  for (const tx of transactions) {
    if (tx.deleted_at !== null) continue;
    switch (tx.type) {
      case 'income':
      case 'goal_withdrawal':
        add(tx.pocket_id, tx.amount);
        break;
      case 'expense':
      case 'goal_deposit':
        add(tx.pocket_id, -tx.amount);
        break;
      case 'transfer':
        add(tx.pocket_id, -tx.amount);
        add(tx.to_pocket_id, tx.amount);
        break;
    }
  }
  return balances;
}

/** Total balance: pockets that count in the total, not archived nor deleted. */
export function totalBalance(pockets: readonly BalancePocket[], balances: ReadonlyMap<string, number>): number {
  return pockets
    .filter((p) => p.include_in_total && p.archived_at === null && p.deleted_at === null)
    .reduce((sum, p) => sum + (balances.get(p.id) ?? 0), 0);
}
