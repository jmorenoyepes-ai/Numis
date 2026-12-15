import type { LockMode } from '@/repos/deviceSettings';

/**
 * What the app shows about the lock (docs/08 › diagrama):
 * - `setup`: the user hasn't chosen yet → "Protege tu plata con tu huella".
 * - `no-device-lock`: the phone has no huella/PIN → recommend turning it on (RF-LOCK-02).
 * - `locked`: ask for huella/PIN before showing any financial data.
 * - `unlocked`: the app can be used.
 */
export type LockStatus = 'setup' | 'no-device-lock' | 'locked' | 'unlocked';

/** Status when the app opens, before the user does anything. */
export function statusOnLaunch(mode: LockMode | null, deviceHasLock: boolean): LockStatus {
  if (mode === 'none') return 'unlocked';
  if (!deviceHasLock) return 'no-device-lock'; // also if they removed the huella later (docs/08)
  return mode === 'device' ? 'locked' : 'setup';
}

/**
 * Whether coming back from the background must lock again (RF-LOCK-03).
 * `relockAfter = 0` means "inmediato": any trip to the background locks.
 */
export function shouldRelock(backgroundAtMs: number, nowMs: number, relockAfterSec: number): boolean {
  return nowMs - backgroundAtMs >= relockAfterSec * 1000;
}
