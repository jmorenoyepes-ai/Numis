import { useEffect, useMemo } from 'react';
import { create } from 'zustand';
import type { Db } from '@/db/database';
import { getDb } from '@/db/client';
import type { RepoContext } from '@/repos';
import { useSession } from '@/features/auth/useSession';

interface LocalDataState {
  db: Db | null;
  /** Goes up after every local write, so every screen reading data refreshes. */
  version: number;
  open(): Promise<void>;
  changed(): void;
}

/** The local database for the hooks (CLAUDE.md, regla 1: screens only read SQLite). */
export const useLocalData = create<LocalDataState>()((set, get) => ({
  db: null,
  version: 0,
  async open() {
    if (!get().db) set({ db: await getDb() });
  },
  changed() {
    set((s) => ({ version: s.version + 1 }));
  },
}));

/** The repos context of the signed-in user, or null while the database opens / signed out. */
export function useRepoContext(): RepoContext | null {
  const db = useLocalData((s) => s.db);
  const userId = useSession((s) => s.profile?.id ?? null);
  useEffect(() => {
    if (!db) void useLocalData.getState().open();
  }, [db]);
  return useMemo(() => (db && userId ? { db, userId } : null), [db, userId]);
}

/**
 * Runs a synchronous read and runs it again after any local write. Returns `undefined`
 * until the database is open (show a skeleton then, docs/09 › Estados).
 */
export function useLocalQuery<T>(query: (ctx: RepoContext) => T, deps: readonly unknown[]): T | undefined {
  const ctx = useRepoContext();
  const version = useLocalData((s) => s.version);
  const key = JSON.stringify(deps);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- runs again only when its inputs (`key`) or the data change
  return useMemo(() => (ctx ? query(ctx) : undefined), [ctx, version, key]);
}

/** Wraps a write: runs it with the context and refreshes every query. */
export function useLocalWrite() {
  const ctx = useRepoContext();
  return useMemo(
    () =>
      <T>(write: (ctx: RepoContext) => T): T => {
        if (!ctx) throw new Error('La base local todavía no está lista');
        const result = write(ctx);
        useLocalData.getState().changed();
        return result;
      },
    [ctx],
  );
}
