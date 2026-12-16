import type { Profile } from '@numis/shared';
import { eq, sql } from 'drizzle-orm';
import type { Db } from '@/db/database';
import { profiles } from '@/db/schema';
import { nowIsoUtc } from '@/lib/clock';
import { RepoError } from './base';

export type ProfileRow = typeof profiles.$inferSelect;

export const profilesRepo = {
  get: (db: Db, userId: string): ProfileRow | undefined => db.select().from(profiles).where(eq(profiles.id, userId)).get(),

  /**
   * Changes some preferences that travel between phones (docs/05 › prefs) and keeps the
   * rest. Marked `pending` so the sync uploads it. Keys set to `undefined` are removed.
   */
  updatePrefs(db: Db, userId: string, patch: Record<string, unknown>, now: Date = new Date()): ProfileRow {
    const current = profilesRepo.get(db, userId);
    if (!current) throw new RepoError('NOT_FOUND', 'Ese perfil no existe');
    const prefs: Record<string, unknown> = { ...current.prefs, ...patch };
    for (const key of Object.keys(prefs)) if (prefs[key] === undefined) delete prefs[key];
    return db
      .update(profiles)
      .set({ prefs, updated_at: nowIsoUtc(now), sync_status: 'pending', local_version: sql`local_version + 1` })
      .where(eq(profiles.id, userId))
      .returning()
      .get();
  },

  /** Saves the profile the server sent (signup/login). It is already synced. */
  saveFromServer(db: Db, p: Profile): ProfileRow {
    const row = { ...p, sync_status: 'synced' as const, local_version: 0 };
    return db
      .insert(profiles)
      .values(row)
      .onConflictDoUpdate({ target: profiles.id, set: row })
      .returning()
      .get();
  },
};
