import type { LockMode, RelockAfter } from '@/repos/deviceSettings';
import { shouldRelock, statusOnLaunch, type LockStatus } from './policy';

/** What the controller needs from the phone. The real one uses expo-local-authentication. */
export interface DeviceAuth {
  /** True if the phone has huella, rostro or PIN/patrón configured. */
  hasDeviceLock(): Promise<boolean>;
  /** Shows the system prompt (huella, falling back to the phone PIN). True if it passed. */
  authenticate(): Promise<boolean>;
}

/** Where the lock choices are saved (device_settings in SQLite). */
export interface LockSettings {
  lockMode(): LockMode | null;
  setLockMode(mode: LockMode): void;
  relockAfter(): RelockAfter;
  setRelockAfter(seconds: RelockAfter): void;
}

export interface LockController {
  status(): LockStatus;
  /** Reads the settings and the phone; call it when the app opens. */
  start(): Promise<LockStatus>;
  /** "Desbloquear": the system prompt. Stays locked if it fails or is cancelled. */
  unlock(): Promise<LockStatus>;
  /** HU-04: confirm the huella once and turn the lock on. */
  enableDeviceLock(): Promise<LockStatus>;
  /** "Seguir sin bloqueo (no recomendado)". */
  continueWithoutLock(): LockStatus;
  setRelockAfter(seconds: RelockAfter): void;
  /** Call from AppState: 'background'/'inactive' → wentToBackground, 'active' → cameToForeground. */
  wentToBackground(): void;
  cameToForeground(): Promise<LockStatus>;
  subscribe(listener: (status: LockStatus) => void): () => void;
}

export function createLockController(deps: {
  device: DeviceAuth;
  settings: LockSettings;
  now?: () => number;
}): LockController {
  const now = deps.now ?? Date.now;
  let status: LockStatus = 'locked'; // safe default: nothing is shown until start() decides
  let backgroundAt: number | null = null;
  let authenticating = false;
  const listeners = new Set<(s: LockStatus) => void>();

  const set = (next: LockStatus) => {
    if (next !== status) {
      status = next;
      listeners.forEach((l) => l(next));
    }
    return status;
  };

  const prompt = async (): Promise<boolean> => {
    if (authenticating) return false; // the system prompt is already on screen
    authenticating = true;
    try {
      return await deps.device.authenticate();
    } catch {
      return false;
    } finally {
      authenticating = false;
    }
  };

  return {
    status: () => status,

    async start() {
      return set(statusOnLaunch(deps.settings.lockMode(), await deps.device.hasDeviceLock()));
    },

    async unlock() {
      if (status !== 'locked') return status;
      return set((await prompt()) ? 'unlocked' : 'locked');
    },

    async enableDeviceLock() {
      if (!(await deps.device.hasDeviceLock())) return set('no-device-lock');
      if (!(await prompt())) return status;
      deps.settings.setLockMode('device');
      return set('unlocked');
    },

    continueWithoutLock() {
      deps.settings.setLockMode('none');
      return set('unlocked');
    },

    setRelockAfter: (seconds) => deps.settings.setRelockAfter(seconds),

    wentToBackground() {
      // The system prompt itself sends the app to 'inactive': that's not leaving the app.
      if (status === 'unlocked' && !authenticating) backgroundAt ??= now();
    },

    async cameToForeground() {
      const leftAt = backgroundAt;
      backgroundAt = null;
      if (leftAt === null || deps.settings.lockMode() !== 'device') return status;
      if (!(await deps.device.hasDeviceLock())) return set('no-device-lock');
      if (shouldRelock(leftAt, now(), deps.settings.relockAfter())) return set('locked');
      return status;
    },

    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
