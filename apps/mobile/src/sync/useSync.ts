import { addNetworkStateListener } from 'expo-network';
import { AppState } from 'react-native';
import { create } from 'zustand';
import type { Db } from '@/db/database';
import { appEnv } from '@/lib/env';
import { accessToken, supabase } from '@/lib/supabase';
import { deviceSettingsRepo } from '@/repos/deviceSettings';
import { createSyncEngine, syncSummary, type SyncEngine } from './engine';
import { attempt, createSyncScheduler } from './scheduler';
import { downloadProfilePhoto, deleteProfilePhoto, uploadProfilePhoto } from '@/lib/profilePhoto';
import { receiveAvatar, sendAvatar, type AvatarFiles } from './avatar';
import { apiTransport, avatarTransport } from './transport';

const avatarFiles: AvatarFiles = { upload: uploadProfilePhoto, download: downloadProfilePhoto, remove: deleteProfilePhoto };

type Summary = ReturnType<typeof syncSummary>;

export interface SyncState extends Summary {
  /**
   * `syncing` while a cycle runs · `waiting` when the last try failed and it will retry
   * by itself (no internet, server down: never show an alert, RF-SYNC-06) ·
   * `needs-login` when the session expired (the data stays) · `idle` otherwise.
   */
  status: 'idle' | 'syncing' | 'waiting' | 'needs-login';
  /** "Sincronizar ahora" and pull-to-refresh (RF-SYNC-02, RF-SYNC-05). */
  syncNow(): Promise<void>;
  /** Reads the pending count again (call it after local writes if the screen shows it). */
  refresh(): void;
}

let db: Db | null = null;
let request: () => Promise<void> = async () => undefined;

/** State for the pending indicator and Ajustes › Sincronización (HU-20, HU-22). */
export const useSync = create<SyncState>()((set) => ({
  status: 'idle',
  pending: 0,
  errors: [],
  lastSyncAt: null,
  syncNow: () => request(),
  refresh: () => {
    if (db) set(syncSummary(db));
  },
}));

/**
 * Call once when there is a signed-in user (root layout), with a callback that refreshes the
 * screens after rows arrive. Syncs on start, on coming back from the background, when the
 * internet comes back and every 5 min (RF-SYNC-02). Returns a cleanup function.
 */
export function startSync(database: Db, onDataChanged: () => void = () => undefined): () => void {
  db = database;
  const engine: SyncEngine = createSyncEngine({
    db: database,
    transport: apiTransport(appEnv().apiUrl, accessToken),
    deviceId: deviceSettingsRepo.deviceId(database),
  });

  const avatars = avatarTransport(appEnv().apiUrl, accessToken);

  const scheduler = createSyncScheduler(async () => {
    useSync.setState({ status: 'syncing' });
    let changed = false;
    const outcome = await attempt(
      async () => {
        const userId = deviceSettingsRepo.currentUserId(database);
        // The photo never blocks the data: its errors are logged and retried next cycle.
        const photo = async (step: typeof sendAvatar) =>
          userId ? step(database, userId, avatars, avatarFiles).catch((error: unknown) => (console.warn('[sync] foto', error), false)) : false;
        const sent = await photo(sendAvatar);
        const report = await engine.sync();
        const received = await photo(receiveAvatar);
        changed = report.pulled > 0 || report.pushed > 0 || report.rejected > 0 || sent || received;
      },
      async () => !(await supabase().auth.refreshSession()).error,
      (error) => console.warn('[sync] se reintentará', error),
    );
    useSync.setState({
      ...syncSummary(database),
      status: outcome === 'ok' ? 'idle' : outcome === 'retry' ? 'waiting' : 'needs-login',
    });
    if (changed) onDataChanged();
    return outcome;
  });
  request = scheduler.request;

  const appState = AppState.addEventListener('change', (state) => {
    if (state === 'active') void scheduler.request();
  });
  const network = addNetworkStateListener(({ isConnected, isInternetReachable }) => {
    if (isConnected && isInternetReachable !== false) void scheduler.request();
  });
  useSync.getState().refresh();
  void scheduler.request();

  return () => {
    scheduler.stop();
    appState.remove();
    network.remove();
    request = async () => undefined;
    db = null;
  };
}
