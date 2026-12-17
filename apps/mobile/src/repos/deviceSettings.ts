import { newId } from '@numis/shared';
import { eq } from 'drizzle-orm';
import type { Db } from '@/db/database';
import { deviceSettings } from '@/db/schema';

/**
 * Settings of this phone only; they don't sync (docs/05 › profiles, nota).
 * Values are stored as text and parsed here, so callers get typed values.
 */
export const RELOCK_OPTIONS = [0, 30, 60, 300] as const;
export type RelockAfter = (typeof RELOCK_OPTIONS)[number];
export const DEFAULT_RELOCK_AFTER: RelockAfter = 60;

/** `device`: huella/rostro/PIN del sistema · `none`: the user chose "Seguir sin bloqueo". */
export type LockMode = 'device' | 'none';

const KEYS = {
  currentUserId: 'current_user_id',
  lockMode: 'lock_mode',
  relockAfter: 'relock_after',
  deviceId: 'device_id',
  needsOnboarding: 'needs_onboarding',
  pocketMode: 'pocket_mode',
  hideAmounts: 'hide_amounts',
  profilePhoto: 'profile_photo',
  profilePhotoRemote: 'profile_photo_remote',
  profilePhotoPending: 'profile_photo_pending',
  celebratedGoals: 'celebrated_goals',
} as const;

function read(db: Db, key: string): string | undefined {
  return db.select().from(deviceSettings).where(eq(deviceSettings.key, key)).get()?.value;
}

function write(db: Db, key: string, value: string | null): void {
  if (value === null) {
    db.delete(deviceSettings).where(eq(deviceSettings.key, key)).run();
    return;
  }
  db.insert(deviceSettings)
    .values({ key, value })
    .onConflictDoUpdate({ target: deviceSettings.key, set: { value } })
    .run();
}

export const deviceSettingsRepo = {
  /** User signed in on this phone, or null. Kept locally so the app opens without internet (RF-AUTH-06). */
  currentUserId: (db: Db): string | null => read(db, KEYS.currentUserId) ?? null,
  setCurrentUserId: (db: Db, userId: string | null) => write(db, KEYS.currentUserId, userId),

  /** null until the user goes through "Configurar el desbloqueo" (HU-04). */
  lockMode: (db: Db): LockMode | null => {
    const v = read(db, KEYS.lockMode);
    return v === 'device' || v === 'none' ? v : null;
  },
  setLockMode: (db: Db, mode: LockMode | null) => write(db, KEYS.lockMode, mode),

  /** Seconds in the background before asking again (RF-LOCK-03). */
  relockAfter: (db: Db): RelockAfter => {
    const v = Number(read(db, KEYS.relockAfter));
    return (RELOCK_OPTIONS as readonly number[]).includes(v)
      ? (v as RelockAfter)
      : DEFAULT_RELOCK_AFTER;
  },
  setRelockAfter: (db: Db, seconds: RelockAfter) => write(db, KEYS.relockAfter, String(seconds)),

  /**
   * True right after creating an account, until onboarding finishes (HU-05, HU-06). Never set
   * by signing in: that account's pockets and categories come from the sync (docs/06).
   */
  needsOnboarding: (db: Db): boolean => read(db, KEYS.needsOnboarding) === '1',
  setNeedsOnboarding: (db: Db, value: boolean) =>
    write(db, KEYS.needsOnboarding, value ? '1' : null),

  /**
   * Modo bolsillo (RF-LOCK-06): register from a shortcut, widget or reminder without
   * unlocking. On by default; when off, those entries ask to unlock first.
   */
  pocketModeEnabled: (db: Db): boolean => read(db, KEYS.pocketMode) !== 'off',
  setPocketModeEnabled: (db: Db, enabled: boolean) =>
    write(db, KEYS.pocketMode, enabled ? null : 'off'),

  /** Show "$ ••••" instead of amounts in Inicio (RF-SET-04). Off by default. */
  hideAmounts: (db: Db): boolean => read(db, KEYS.hideAmounts) === '1',
  setHideAmounts: (db: Db, hide: boolean) => write(db, KEYS.hideAmounts, hide ? '1' : null),

  /** Profile photo of that user on this phone (a file in the app's documents), or null (RF-SET-02). */
  profilePhoto: (db: Db, userId: string): string | null =>
    read(db, `${KEYS.profilePhoto}:${userId}`) ?? null,
  setProfilePhoto: (db: Db, userId: string, uri: string | null) =>
    write(db, `${KEYS.profilePhoto}:${userId}`, uri),
  /** Storage path the local photo is a copy of (so the sync knows when another phone changed it). */
  profilePhotoRemote: (db: Db, userId: string): string | null =>
    read(db, `${KEYS.profilePhotoRemote}:${userId}`) ?? null,
  setProfilePhotoRemote: (db: Db, userId: string, path: string | null) =>
    write(db, `${KEYS.profilePhotoRemote}:${userId}`, path),
  /** A change made on this phone that the sync still has to send: upload the new photo or remove it. */
  profilePhotoPending: (db: Db, userId: string): 'upload' | 'remove' | null => {
    const value = read(db, `${KEYS.profilePhotoPending}:${userId}`);
    return value === 'upload' || value === 'remove' ? value : null;
  },
  setProfilePhotoPending: (db: Db, userId: string, value: 'upload' | 'remove' | null) =>
    write(db, `${KEYS.profilePhotoPending}:${userId}`, value),

  /**
   * Goals already announced as completed on this phone (RF-NOTIF-03), so the notice comes once.
   * null until the first check, which only records the goals that were already completed.
   */
  celebratedGoals: (db: Db, userId: string): string[] | null => {
    const value = read(db, `${KEYS.celebratedGoals}:${userId}`);
    if (value === undefined) return null;
    try {
      const parsed: unknown = JSON.parse(value);
      return Array.isArray(parsed)
        ? parsed.filter((id): id is string => typeof id === 'string')
        : [];
    } catch {
      return [];
    }
  },
  setCelebratedGoals: (db: Db, userId: string, ids: readonly string[]) =>
    write(db, `${KEYS.celebratedGoals}:${userId}`, JSON.stringify(ids)),

  /** Random id of this install, sent with each push (docs/07). Created the first time it is asked for. */
  deviceId: (db: Db): string => {
    const existing = read(db, KEYS.deviceId);
    if (existing) return existing;
    const id = newId();
    write(db, KEYS.deviceId, id);
    return id;
  },
};
