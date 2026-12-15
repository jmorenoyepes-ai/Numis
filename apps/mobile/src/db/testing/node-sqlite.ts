/// <reference types="node" />
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import type { SQLiteDatabase } from 'expo-sqlite';
import { createDb, type Db } from '../database';

/**
 * Minimal stand-in for expo-sqlite's SQLiteDatabase, backed by Node's built-in
 * SQLite. It implements only what drizzle-orm/expo-sqlite calls, so tests run the
 * same driver as the phone without native modules (docs/14).
 */
function nodeSqliteClient(path = ':memory:') {
  const raw = new DatabaseSync(path);
  const toParams = (params: unknown[] = []) => params.map((p) => (p === undefined ? null : p)) as SQLInputValue[];

  return {
    execSync: (source: string) => raw.exec(source),
    prepareSync(source: string) {
      const objects = raw.prepare(source);
      const arrays = raw.prepare(source);
      arrays.setReturnArrays(true);
      return {
        executeSync(params?: unknown[]) {
          const p = toParams(params);
          // Reading statements return rows; writing ones report changes.
          if (objects.columns().length > 0) {
            const rows = objects.all(...p);
            return { changes: 0, lastInsertRowId: 0, getAllSync: () => rows, getFirstSync: () => rows[0] ?? null };
          }
          const { changes, lastInsertRowid } = objects.run(...p);
          return {
            changes: Number(changes),
            lastInsertRowId: Number(lastInsertRowid),
            getAllSync: () => [],
            getFirstSync: () => null,
          };
        },
        executeForRawResultSync(params?: unknown[]) {
          const rows = arrays.all(...toParams(params));
          return { getAllSync: () => rows, getFirstSync: () => rows[0] ?? null };
        },
        finalizeSync: () => undefined,
      };
    },
    closeSync: () => raw.close(),
  };
}

/** A fresh, migrated in-memory database for a test. */
export function createTestDb(): Promise<Db> {
  return createDb(nodeSqliteClient() as unknown as SQLiteDatabase);
}
