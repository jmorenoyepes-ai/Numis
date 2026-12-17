'use client';

import {
  newId,
  type Category,
  type Goal,
  type Pocket,
  type Profile,
  type Transaction,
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
 * without one the panel shows the demo. Writes go to /api/v1/web/changes and, once saved,
 * reach the phones by the normal sync.
 */
export type DataMode = 'loading' | 'live' | 'demo';

export interface NumisData {
  mode: DataMode;
  profile: Profile | null;
  pockets: Pocket[];
  categories: Category[];
  goals: Goal[];
  transactions: Transaction[];
  /** Reference "today": the real clock with a session, the demo's fixed date without one. */
  now: Date;
  /** null when the last save worked. */
  error: string | null;
  addMovement(input: NewMovement): Promise<boolean>;
  signOut(): Promise<void>;
}

export interface NewMovement {
  type: 'expense' | 'income';
  amount: number;
  pocketId: string;
  categoryId: string | null;
  note: string | null;
}

interface WebData {
  profile: Profile | null;
  pockets: Pocket[];
  categories: Category[];
  goals: Goal[];
  transactions: Transaction[];
}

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

  const addMovement = useCallback(
    async (input: NewMovement) => {
      const nowIso = new Date().toISOString();
      const row: Transaction = {
        id: newId(),
        user_id: data.profile?.id ?? DEMO_USER_ID,
        type: input.type,
        amount: input.amount,
        pocket_id: input.pocketId,
        category_id: input.categoryId,
        to_pocket_id: null,
        goal_id: null,
        note: input.note,
        source: 'manual',
        recurring_rule_id: null,
        occurred_at: mode === 'live' ? nowIso : DEMO_NOW.toISOString(),
        created_at: nowIso,
        updated_at: nowIso,
        deleted_at: null,
        server_version: null,
      };
      if (mode === 'live') {
        const response = await fetch('/api/v1/web/changes', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ changes: [{ table: 'transactions', row }] }),
        });
        if (!response.ok) {
          setError(await errorMessage(response));
          return false;
        }
      }
      setError(null);
      setData((prev) => ({ ...prev, transactions: [row, ...prev.transactions] }));
      return true;
    },
    [data.profile, mode],
  );

  const signOut = useCallback(async () => {
    await fetch('/api/v1/web/session', { method: 'DELETE' }).catch(() => undefined);
    setData(DEMO);
    setMode('demo');
  }, []);
  return { mode, ...data, now: mode === 'live' ? liveNow : DEMO_NOW, error, addMovement, signOut };
}
