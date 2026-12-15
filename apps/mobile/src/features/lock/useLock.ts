import { AppState } from 'react-native';
import { create } from 'zustand';
import type { Db } from '@/db/database';
import { deviceSettingsRepo, type RelockAfter } from '@/repos/deviceSettings';
import { createLockController, type LockController } from './controller';
import { deviceAuth } from './device';
import type { LockStatus } from './policy';

interface LockState {
  /** `checking` until startLock() has read the settings. Show nothing financial unless `unlocked`. */
  status: LockStatus | 'checking';
  relockAfter: RelockAfter;
  unlock(): Promise<void>;
  enableDeviceLock(): Promise<void>;
  continueWithoutLock(): void;
  setRelockAfter(seconds: RelockAfter): void;
}

let controller: LockController | null = null;
const noController = () => Promise.resolve();

/**
 * Lock state for the screens (HU-04, RF-LOCK-01..05). Contract for D:
 * - `checking` → splash · `setup` → "Protege tu plata con tu huella" (enableDeviceLock / continueWithoutLock)
 * - `no-device-lock` → recommend turning it on (Abrir ajustes / continueWithoutLock)
 * - `locked` → Bloqueo screen, call unlock() on open and on "Desbloquear" · `unlocked` → the app.
 */
export const useLock = create<LockState>()(() => ({
  status: 'checking',
  relockAfter: 60,
  unlock: noController,
  enableDeviceLock: noController,
  continueWithoutLock: () => undefined,
  setRelockAfter: () => undefined,
}));

/** Call once after sign-in is known (root layout). Returns a cleanup function. */
export function startLock(db: Db): () => void {
  const c = createLockController({
    device: deviceAuth,
    settings: {
      lockMode: () => deviceSettingsRepo.lockMode(db),
      setLockMode: (mode) => deviceSettingsRepo.setLockMode(db, mode),
      relockAfter: () => deviceSettingsRepo.relockAfter(db),
      setRelockAfter: (s) => deviceSettingsRepo.setRelockAfter(db, s),
    },
  });
  controller = c;

  useLock.setState({
    relockAfter: deviceSettingsRepo.relockAfter(db),
    unlock: async () => void (await c.unlock()),
    enableDeviceLock: async () => void (await c.enableDeviceLock()),
    continueWithoutLock: () => void c.continueWithoutLock(),
    setRelockAfter: (seconds) => {
      c.setRelockAfter(seconds);
      useLock.setState({ relockAfter: seconds });
    },
  });

  const unsubscribe = c.subscribe((status) => useLock.setState({ status }));
  const appState = AppState.addEventListener('change', (state) => {
    if (state === 'active') void c.cameToForeground();
    else c.wentToBackground();
  });
  void c.start().then((status) => useLock.setState({ status }));

  return () => {
    unsubscribe();
    appState.remove();
    if (controller === c) controller = null;
  };
}
