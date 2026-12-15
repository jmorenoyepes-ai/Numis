import type { Profile } from '@numis/shared';
import { eq } from 'drizzle-orm';
import type { Db } from '@/db/database';
import { profiles } from '@/db/schema';

export type ProfileRow = typeof profiles.$inferSelect;

export const profilesRepo = {
  get: (db: Db, userId: string): ProfileRow | undefined => db.select().from(profiles).where(eq(profiles.id, userId)).get(),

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
