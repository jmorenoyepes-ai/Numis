import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api';
import { attempt, createSyncScheduler, PERIODIC_MS, RETRY_DELAYS_MS, type SyncOutcome, type Timers } from './scheduler';

/** Timers you advance by hand. */
function fakeTimers() {
  const pending: { fn: () => void; ms: number; id: number }[] = [];
  let next = 0;
  const timers: Timers = {
    set(fn, ms) {
      pending.push({ fn, ms, id: ++next });
      return next;
    },
    clear(handle) {
      const i = pending.findIndex((p) => p.id === handle);
      if (i >= 0) pending.splice(i, 1);
    },
  };
  return {
    timers,
    pending,
    /** Fires the only scheduled timer and returns its delay. */
    async fire() {
      const t = pending.shift();
      if (!t) throw new Error('no timer');
      t.fn();
      await new Promise((r) => setTimeout(r, 0));
      return t.ms;
    },
  };
}

describe('attempt (RF-SYNC-06)', () => {
  it('never throws: network errors and 5xx mean "try later"', async () => {
    const fail = (e: unknown) => () => Promise.reject(e);
    expect(await attempt(fail(new ApiError('NETWORK', 'sin red')), async () => true)).toBe('retry');
    expect(await attempt(fail(new ApiError('INTERNAL', 'x', 500)), async () => true)).toBe('retry');
    expect(await attempt(async () => undefined, async () => true)).toBe('ok');
  });

  it('a 401 refreshes the token once and tries again; if that fails, asks to sign in', async () => {
    let calls = 0;
    const expiredOnce = async () => {
      calls++;
      if (calls === 1) throw new ApiError('UNAUTHORIZED', 'vencida', 401);
    };
    expect(await attempt(expiredOnce, async () => true)).toBe('ok');
    expect(calls).toBe(2);
    const alwaysExpired = async () => {
      throw new ApiError('UNAUTHORIZED', 'vencida', 401);
    };
    expect(await attempt(alwaysExpired, async () => true)).toBe('signed-out');
    expect(await attempt(alwaysExpired, async () => false)).toBe('signed-out');
  });
});

describe('scheduler (RF-SYNC-02, docs/06 › Reintentos)', () => {
  it('backs off 5 s, 15 s, 1 min, 5 min and goes back to every 5 min once it works', async () => {
    const outcomes: SyncOutcome[] = ['retry', 'retry', 'retry', 'retry', 'retry', 'ok'];
    const t = fakeTimers();
    const s = createSyncScheduler(async () => outcomes.shift() ?? 'ok', t.timers);
    await s.request();
    const delays = [];
    for (let i = 0; i < 5; i++) delays.push(await t.fire());
    expect(delays).toEqual([...RETRY_DELAYS_MS, RETRY_DELAYS_MS[3]]);
    expect(t.pending.map((p) => p.ms)).toEqual([PERIODIC_MS]);
  });

  it('a trigger during a cycle runs one more cycle right after, not two at once', async () => {
    let active = 0;
    let max = 0;
    let runs = 0;
    let release: () => void = () => undefined;
    const t = fakeTimers();
    const s = createSyncScheduler(async () => {
      runs++;
      active++;
      max = Math.max(max, active);
      if (runs === 1) await new Promise<void>((r) => (release = r));
      active--;
      return 'ok';
    }, t.timers);
    const first = s.request();
    void s.request();
    void s.request();
    release();
    await first;
    expect(runs).toBe(2);
    expect(max).toBe(1);
  });

  it('a trigger cancels the pending retry and runs now (internet came back)', async () => {
    const outcomes: SyncOutcome[] = ['retry', 'ok'];
    const t = fakeTimers();
    const s = createSyncScheduler(async () => outcomes.shift() ?? 'ok', t.timers);
    await s.request();
    expect(t.pending.map((p) => p.ms)).toEqual([RETRY_DELAYS_MS[0]]);
    await s.request();
    expect(t.pending.map((p) => p.ms)).toEqual([PERIODIC_MS]);
  });

  it('stops scheduling when the session is gone, and after stop()', async () => {
    const t = fakeTimers();
    const s = createSyncScheduler(async () => 'signed-out', t.timers);
    await s.request();
    expect(t.pending).toHaveLength(0);
    const ok = createSyncScheduler(async () => 'ok', t.timers);
    await ok.request();
    ok.stop();
    expect(t.pending).toHaveLength(0);
  });
});
