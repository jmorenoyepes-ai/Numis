import { ApiError } from '@/lib/api';

/** How one attempt ended: fine, try later (no internet, 5xx…), or the session is gone. */
export type SyncOutcome = 'ok' | 'retry' | 'signed-out';

/** Waits after consecutive failures (docs/06 › Reintentos): 5 s, 15 s, 1 min, then every 5 min. */
export const RETRY_DELAYS_MS = [5_000, 15_000, 60_000, 300_000] as const;
/** While the app is open and everything is fine, sync every 5 min (RF-SYNC-02). */
export const PERIODIC_MS = 300_000;

/**
 * Runs a cycle and classifies its error, never throwing (RF-SYNC-06: a failure must not
 * block the app). A 401 refreshes the token once and tries again before giving up.
 */
export async function attempt(
  cycle: () => Promise<unknown>,
  refreshSession: () => Promise<boolean>,
  onError: (error: unknown) => void = () => undefined,
): Promise<SyncOutcome> {
  try {
    await cycle();
    return 'ok';
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      if (await refreshSession()) return attempt(cycle, async () => false, onError);
      return 'signed-out';
    }
    onError(error);
    return 'retry';
  }
}

export interface Timers {
  set(fn: () => void, ms: number): unknown;
  clear(handle: unknown): void;
}

const realTimers: Timers = {
  set: (fn, ms) => setTimeout(fn, ms),
  clear: (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
};

/**
 * Decides when the next cycle runs. `request()` is the trigger for opening the app, coming
 * back from the background, getting internet back and pull-to-refresh: it runs now, or right
 * after the current cycle if one is running.
 */
export function createSyncScheduler(run: () => Promise<SyncOutcome>, timers: Timers = realTimers) {
  let timer: unknown = null;
  let running = false;
  let again = false;
  let failures = 0;
  let stopped = false;

  const schedule = (ms: number) => {
    if (timer !== null) timers.clear(timer);
    timer = timers.set(() => {
      timer = null;
      void request();
    }, ms);
  };

  async function request(): Promise<void> {
    if (stopped) return;
    if (running) {
      again = true;
      return;
    }
    running = true;
    if (timer !== null) {
      timers.clear(timer);
      timer = null;
    }
    const outcome = await run();
    running = false;
    if (stopped) return;
    if (outcome === 'ok') {
      failures = 0;
      if (again) {
        again = false;
        return request();
      }
      schedule(PERIODIC_MS);
    } else if (outcome === 'retry') {
      again = false;
      schedule(RETRY_DELAYS_MS[Math.min(failures, RETRY_DELAYS_MS.length - 1)] ?? PERIODIC_MS);
      failures++;
    }
    // 'signed-out': wait until the user signs in again (the data stays on the phone).
  }

  return {
    request,
    stop() {
      stopped = true;
      if (timer !== null) timers.clear(timer);
      timer = null;
    },
  };
}
