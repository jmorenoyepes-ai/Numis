import { formatCOP, groupByDay, periodRange, periodTotals, type DayGroup, type PeriodTotals } from '@numis/shared';
import {
  categoriesRepo,
  pocketsRepo,
  RepoError,
  transactionsRepo,
  type CategoryRow,
  type PocketRow,
  type RepoContext,
  type TransactionFilters,
  type TransactionRow,
} from '@/repos';

export type MovementKind = 'expense' | 'income';

/** What the quick-add sheet needs when it opens (HU-10, RF-TX-03). */
export interface QuickAddDefaults {
  pockets: PocketRow[];
  /** All active categories of the kind, for the "more" picker. */
  categories: CategoryRow[];
  /** The 6 chips: most used first. */
  topCategories: CategoryRow[];
  /** Preselected values: the last used, or the first available. */
  last: { categoryId: string | null; pocketId: string | null };
}

export interface QuickAddInput {
  type: MovementKind;
  amount: number;
  categoryId: string;
  pocketId: string;
  note?: string | null;
  /** ISO instant; defaults to now. */
  occurredAt?: string;
  /** Where it was registered from (docs/05 › transactions.source). Defaults to `manual`. */
  source?: 'manual' | 'quick_template' | 'shortcut' | 'pocket_mode' | 'widget';
}

/** A pocket with its computed balance (RF-POCKET-04). */
export type PocketWithBalance = PocketRow & { balance: number };

export interface HomeSummary {
  total: number;
  pockets: PocketWithBalance[];
  /** The last 5 movements (HU-16). */
  recent: TransactionRow[];
  /** Income and expense of the current month (transfers don't count). */
  month: PeriodTotals;
}

export function quickAddDefaults(ctx: RepoContext, type: MovementKind): QuickAddDefaults {
  const pockets = pocketsRepo.list(ctx);
  const categories = categoriesRepo.list(ctx, { kind: type });
  const byId = new Map(categories.map((c) => [c.id, c]));
  const topCategories = transactionsRepo
    .topCategoryIds(ctx, type)
    .map((id) => byId.get(id))
    .filter((c): c is CategoryRow => c !== undefined);
  const last = transactionsRepo.lastUsed(ctx, type);
  return {
    pockets,
    categories,
    topCategories,
    last: {
      categoryId: last.categoryId ?? topCategories[0]?.id ?? null,
      pocketId: last.pocketId ?? pockets[0]?.id ?? null,
    },
  };
}

/** "Listo: −$ 3.200 en Transporte" (docs/09 › Registro rápido). Never only color: it has the sign. */
export function confirmationText(tx: Pick<TransactionRow, 'type' | 'amount'>, label: string): string {
  if (tx.type === 'transfer') return `Listo: ${formatCOP(tx.amount)} ${label}`;
  return `Listo: ${formatCOP(tx.amount, tx.type === 'income' ? 'plus' : 'minus')} en ${label}`;
}

/** Saves a movement locally, without internet (RF-TX-01, RF-TX-02). */
export function saveQuickAdd(ctx: RepoContext, input: QuickAddInput): { transaction: TransactionRow; message: string } {
  const transaction = transactionsRepo.create(ctx, {
    type: input.type,
    amount: input.amount,
    category_id: input.categoryId,
    pocket_id: input.pocketId,
    note: input.note?.trim() || null,
    ...(input.source ? { source: input.source } : {}),
    ...(input.occurredAt ? { occurred_at: input.occurredAt } : {}),
  });
  const category = categoriesRepo.get(ctx, input.categoryId);
  return { transaction, message: confirmationText(transaction, category?.name ?? 'Sin categoría') };
}

/** Transfer between pockets with its confirmation text (HU-14). */
export function saveTransfer(
  ctx: RepoContext,
  input: { fromPocketId: string; toPocketId: string; amount: number; note?: string | null },
): { transaction: TransactionRow; message: string } {
  const transaction = transactionsRepo.transfer(ctx, input);
  const from = pocketsRepo.get(ctx, input.fromPocketId)?.name ?? '';
  const to = pocketsRepo.get(ctx, input.toPocketId)?.name ?? '';
  return { transaction, message: confirmationText(transaction, `de ${from} a ${to}`) };
}

/** Pockets with their balance, in the user's order. */
export function pocketsWithBalance(ctx: RepoContext, { includeArchived = false } = {}): PocketWithBalance[] {
  const { byPocket } = transactionsRepo.balances(ctx);
  return pocketsRepo.list(ctx, { includeArchived }).map((p) => ({ ...p, balance: byPocket.get(p.id) ?? 0 }));
}

export function homeSummary(ctx: RepoContext, now: Date = new Date()): HomeSummary {
  const { total } = transactionsRepo.balances(ctx);
  const { start, end } = periodRange('month', now);
  const monthRows = transactionsRepo.list(ctx, {
    from: start.toISOString(),
    to: end.toISOString(),
    types: ['income', 'expense'],
    limit: 100_000,
  });
  return {
    total,
    pockets: pocketsWithBalance(ctx),
    recent: transactionsRepo.list(ctx, { limit: 5 }),
    month: periodTotals(monthRows),
  };
}

/** The movements list grouped by day with each day's total (HU-12, RF-TX-07). */
export function movementsByDay(ctx: RepoContext, filters: TransactionFilters = {}): DayGroup<TransactionRow>[] {
  return groupByDay(transactionsRepo.list(ctx, { limit: 500, ...filters }));
}

/**
 * Soft-deletes a movement and returns how to undo it (RF-TX-06: "Deshacer" for 5 s).
 * The same undo serves the quick-add toast (HU-10).
 */
export function removeMovement(ctx: RepoContext, id: string): { undo: () => TransactionRow } {
  if (!transactionsRepo.get(ctx, id)) throw new RepoError('NOT_FOUND', 'Ese movimiento no existe');
  transactionsRepo.remove(ctx, id);
  return { undo: () => transactionsRepo.restore(ctx, id) };
}
