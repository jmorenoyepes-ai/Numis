'use client';

import {
  newId,
  type Category,
  type Goal,
  type Pocket,
  type Profile,
  type Transaction,
  type TransactionType,
} from '@numis/shared';
import { useCallback, useEffect, useState } from 'react';
import {
  DEMO_CATEGORIES,
  DEMO_GOALS,
  DEMO_POCKETS,
  DEMO_TRANSACTIONS,
  DEMO_USER_ID,
} from './demoData';

/**
 * Data of the web panel (HU-71..HU-73). With a session it comes from /api/v1/web/data;
 * without one the panel shows example data. Writes go to /api/v1/web/changes and, once saved,
 * reach the phones by the normal sync.
 */
export type DataMode = 'loading' | 'live' | 'demo';

export interface NewMovement {
  type: TransactionType;
  amount: number;
  pocketId: string;
  toPocketId?: string | null;
  goalId?: string | null;
  categoryId: string | null;
  note: string | null;
  occurredAt?: string;
}

export interface PocketInput {
  id?: string;
  name: string;
  kind: Pocket['kind'];
  color: string;
  initial_balance: number;
  include_in_total: boolean;
}

export interface CategoryInput {
  id?: string;
  name: string;
  kind: 'income' | 'expense';
  color: string;
  icon?: string;
}

export interface GoalInput {
  id?: string;
  name: string;
  purpose: string | null;
  target_amount: number;
  deadline: string | null;
  color: string;
}

export interface NumisData {
  mode: DataMode;
  profile: Profile | null;
  pockets: Pocket[];
  categories: Category[];
  goals: Goal[];
  transactions: Transaction[];
  /** Reference "today": the real clock with a session, the example's fixed date without one. */
  now: Date;
  /** null when the last save worked. */
  error: string | null;
  clearError(): void;
  addMovement(input: NewMovement): Promise<boolean>;
  updateMovement(tx: Transaction): Promise<boolean>;
  deleteMovement(id: string): Promise<boolean>;
  savePocket(input: PocketInput): Promise<boolean>;
  toggleArchivePocket(id: string): Promise<boolean>;
  saveCategory(input: CategoryInput): Promise<boolean>;
  toggleArchiveCategory(id: string): Promise<boolean>;
  saveGoal(input: GoalInput): Promise<boolean>;
  toggleArchiveGoal(id: string): Promise<boolean>;
  signOut(): Promise<void>;
}

interface WebData {
  profile: Profile | null;
  pockets: Pocket[];
  categories: Category[];
  goals: Goal[];
  transactions: Transaction[];
}

type WebTable = 'pockets' | 'categories' | 'goals' | 'transactions';

const DEMO_NOW = new Date('2026-12-17T12:00:00.000Z');
const DEMO: WebData = {
  profile: null,
  pockets: DEMO_POCKETS,
  categories: DEMO_CATEGORIES,
  goals: DEMO_GOALS,
  transactions: DEMO_TRANSACTIONS,
};

const errorMessage = async (response: Response) => {
  try {
    const body = (await response.json()) as { error?: { message?: string } };
    return body.error?.message ?? 'No se pudo guardar. Intenta de nuevo.';
  } catch {
    return 'No se pudo guardar. Intenta de nuevo.';
  }
};

function upsertById<T extends { id: string }>(list: T[], item: T, prepend = false): T[] {
  const exists = list.some((entry) => entry.id === item.id);
  if (exists) return list.map((entry) => (entry.id === item.id ? item : entry));
  return prepend ? [item, ...list] : [...list, item];
}

export function useNumisData(): NumisData {
  const [mode, setMode] = useState<DataMode>('loading');
  const [data, setData] = useState<WebData>(DEMO);
  const [error, setError] = useState<string | null>(null);
  // Read once the data arrives (not while rendering), so the reports don't recompute on every render.
  const [liveNow, setLiveNow] = useState<Date>(DEMO_NOW);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/v1/web/data', { cache: 'no-store' })
      .then(async (response) => {
        if (cancelled) return;
        if (!response.ok) {
          setMode('demo');
          return;
        }
        setData((await response.json()) as WebData);
        setLiveNow(new Date());
        setMode('live');
      })
      .catch(() => {
        if (!cancelled) setMode('demo');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const userId = data.profile?.id ?? DEMO_USER_ID;

  const commitChange = useCallback(
    async (table: WebTable, row: Record<string, unknown>, onSuccess: () => void) => {
      if (mode === 'live') {
        const response = await fetch('/api/v1/web/changes', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ changes: [{ table, row }] }),
        });
        if (!response.ok) {
          setError(await errorMessage(response));
          return false;
        }
      }
      setError(null);
      onSuccess();
      return true;
    },
    [mode],
  );

  const addMovement = useCallback(
    async (input: NewMovement) => {
      const nowIso = new Date().toISOString();
      const row: Transaction = {
        id: newId(),
        user_id: userId,
        type: input.type,
        amount: input.amount,
        pocket_id: input.pocketId,
        category_id: input.categoryId,
        to_pocket_id: input.toPocketId ?? null,
        goal_id: input.goalId ?? null,
        note: input.note,
        source: 'manual',
        recurring_rule_id: null,
        occurred_at: input.occurredAt ?? (mode === 'live' ? nowIso : DEMO_NOW.toISOString()),
        created_at: nowIso,
        updated_at: nowIso,
        deleted_at: null,
        server_version: null,
      };
      return commitChange('transactions', row, () =>
        setData((prev) => ({ ...prev, transactions: [row, ...prev.transactions] })),
      );
    },
    [commitChange, mode, userId],
  );

  const updateMovement = useCallback(
    async (tx: Transaction) => {
      const row: Transaction = { ...tx, updated_at: new Date().toISOString() };
      return commitChange('transactions', row, () =>
        setData((prev) => ({ ...prev, transactions: upsertById(prev.transactions, row) })),
      );
    },
    [commitChange],
  );

  const deleteMovement = useCallback(
    async (id: string) => {
      const target = data.transactions.find((t) => t.id === id);
      if (!target) return false;
      const nowIso = new Date().toISOString();
      const row: Transaction = { ...target, deleted_at: nowIso, updated_at: nowIso };
      return commitChange('transactions', row, () =>
        setData((prev) => ({
          ...prev,
          transactions: prev.transactions.filter((t) => t.id !== id),
        })),
      );
    },
    [commitChange, data.transactions],
  );

  const savePocket = useCallback(
    async (input: PocketInput) => {
      const nowIso = new Date().toISOString();
      const existing = input.id ? data.pockets.find((p) => p.id === input.id) : undefined;
      const row: Pocket = existing
        ? {
            ...existing,
            name: input.name,
            kind: input.kind,
            color: input.color,
            initial_balance: input.initial_balance,
            include_in_total: input.include_in_total,
            updated_at: nowIso,
          }
        : {
            id: newId(),
            user_id: userId,
            name: input.name,
            kind: input.kind,
            icon: 'wallet',
            color: input.color,
            initial_balance: input.initial_balance,
            include_in_total: input.include_in_total,
            sort_order: data.pockets.length,
            archived_at: null,
            bank_name: null,
            account_mask: null,
            linked_at: null,
            created_at: nowIso,
            updated_at: nowIso,
            deleted_at: null,
            server_version: null,
          };
      return commitChange('pockets', row, () =>
        setData((prev) => ({ ...prev, pockets: upsertById(prev.pockets, row) })),
      );
    },
    [commitChange, data.pockets, userId],
  );

  const toggleArchivePocket = useCallback(
    async (id: string) => {
      const existing = data.pockets.find((p) => p.id === id);
      if (!existing) return false;
      const nowIso = new Date().toISOString();
      const row: Pocket = {
        ...existing,
        archived_at: existing.archived_at ? null : nowIso,
        updated_at: nowIso,
      };
      return commitChange('pockets', row, () =>
        setData((prev) => ({ ...prev, pockets: upsertById(prev.pockets, row) })),
      );
    },
    [commitChange, data.pockets],
  );

  const saveCategory = useCallback(
    async (input: CategoryInput) => {
      const nowIso = new Date().toISOString();
      const existing = input.id ? data.categories.find((c) => c.id === input.id) : undefined;
      const row: Category = existing
        ? {
            ...existing,
            name: input.name,
            kind: input.kind,
            color: input.color,
            icon: input.icon ?? existing.icon,
            updated_at: nowIso,
          }
        : {
            id: newId(),
            user_id: userId,
            name: input.name,
            kind: input.kind,
            icon: input.icon ?? 'tag',
            color: input.color,
            sort_order: data.categories.length,
            archived_at: null,
            created_at: nowIso,
            updated_at: nowIso,
            deleted_at: null,
            server_version: null,
          };
      return commitChange('categories', row, () =>
        setData((prev) => ({ ...prev, categories: upsertById(prev.categories, row) })),
      );
    },
    [commitChange, data.categories, userId],
  );

  const toggleArchiveCategory = useCallback(
    async (id: string) => {
      const existing = data.categories.find((c) => c.id === id);
      if (!existing) return false;
      const nowIso = new Date().toISOString();
      const row: Category = {
        ...existing,
        archived_at: existing.archived_at ? null : nowIso,
        updated_at: nowIso,
      };
      return commitChange('categories', row, () =>
        setData((prev) => ({ ...prev, categories: upsertById(prev.categories, row) })),
      );
    },
    [commitChange, data.categories],
  );

  const saveGoal = useCallback(
    async (input: GoalInput) => {
      const nowIso = new Date().toISOString();
      const existing = input.id ? data.goals.find((g) => g.id === input.id) : undefined;
      const row: Goal = existing
        ? {
            ...existing,
            name: input.name,
            purpose: input.purpose,
            target_amount: input.target_amount,
            deadline: input.deadline,
            color: input.color,
            updated_at: nowIso,
          }
        : {
            id: newId(),
            user_id: userId,
            name: input.name,
            purpose: input.purpose,
            target_amount: input.target_amount,
            deadline: input.deadline,
            icon: 'target',
            color: input.color,
            archived_at: null,
            created_at: nowIso,
            updated_at: nowIso,
            deleted_at: null,
            server_version: null,
          };
      return commitChange('goals', row, () =>
        setData((prev) => ({ ...prev, goals: upsertById(prev.goals, row) })),
      );
    },
    [commitChange, data.goals, userId],
  );

  const toggleArchiveGoal = useCallback(
    async (id: string) => {
      const existing = data.goals.find((g) => g.id === id);
      if (!existing) return false;
      const nowIso = new Date().toISOString();
      const row: Goal = {
        ...existing,
        archived_at: existing.archived_at ? null : nowIso,
        updated_at: nowIso,
      };
      return commitChange('goals', row, () =>
        setData((prev) => ({ ...prev, goals: upsertById(prev.goals, row) })),
      );
    },
    [commitChange, data.goals],
  );

  const signOut = useCallback(async () => {
    await fetch('/api/v1/web/session', { method: 'DELETE' }).catch(() => undefined);
    setData(DEMO);
    setMode('demo');
  }, []);

  return {
    mode,
    ...data,
    now: mode === 'live' ? liveNow : DEMO_NOW,
    error,
    clearError: () => setError(null),
    addMovement,
    updateMovement,
    deleteMovement,
    savePocket,
    toggleArchivePocket,
    saveCategory,
    toggleArchiveCategory,
    saveGoal,
    toggleArchiveGoal,
    signOut,
  };
}
