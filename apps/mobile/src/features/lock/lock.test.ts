import { beforeEach, describe, expect, it } from 'vitest';
import type { LockMode, RelockAfter } from '@/repos/deviceSettings';
import { createLockController, type DeviceAuth, type LockController } from './controller';
import { shouldRelock, statusOnLaunch } from './policy';

describe('statusOnLaunch (docs/08 › diagrama)', () => {
  it('asks to set up the lock the first time if the phone has one', () => {
    expect(statusOnLaunch(null, true)).toBe('setup');
  });
  it('recommends turning on a phone lock when there is none (RF-LOCK-02)', () => {
    expect(statusOnLaunch(null, false)).toBe('no-device-lock');
    expect(statusOnLaunch('device', false)).toBe('no-device-lock'); // they removed it later
  });
  it('locks on open when the lock is on (RF-LOCK-01) and respects "Seguir sin bloqueo"', () => {
    expect(statusOnLaunch('device', true)).toBe('locked');
    expect(statusOnLaunch('none', false)).toBe('unlocked');
  });
});

describe('shouldRelock (RF-LOCK-03)', () => {
  it('locks once the configured time has passed', () => {
    expect(shouldRelock(0, 59_999, 60)).toBe(false);
    expect(shouldRelock(0, 60_000, 60)).toBe(true);
  });
  it('"inmediato" locks on any trip to the background', () => {
    expect(shouldRelock(1_000, 1_000, 0)).toBe(true);
  });
});

describe('lock controller', () => {
  let clock: number;
  let mode: LockMode | null;
  let relock: RelockAfter;
  let device: { hasLock: boolean; passes: boolean; prompts: number };
  let lock: LockController;
  let fakeDevice: DeviceAuth;

  beforeEach(() => {
    fakeDevice = {
      hasDeviceLock: async () => device.hasLock,
      authenticate: async () => {
        device.prompts++;
        return device.passes;
      },
    };
    clock = 0;
    mode = null;
    relock = 60;
    device = { hasLock: true, passes: true, prompts: 0 };
    lock = createLockController({
      device: fakeDevice,
      now: () => clock,
      settings: {
        lockMode: () => mode,
        setLockMode: (m) => (mode = m),
        relockAfter: () => relock,
        setRelockAfter: (s) => (relock = s),
      },
    });
  });

  it('starts locked so nothing is shown before deciding', () => {
    expect(lock.status()).toBe('locked');
  });

  it('HU-04: confirms the huella once, saves the choice and unlocks', async () => {
    expect(await lock.start()).toBe('setup');
    expect(await lock.enableDeviceLock()).toBe('unlocked');
    expect(mode).toBe('device');
    expect(device.prompts).toBe(1);
  });

  it('HU-04: a failed confirmation keeps the setup screen and saves nothing', async () => {
    await lock.start();
    device.passes = false;
    expect(await lock.enableDeviceLock()).toBe('setup');
    expect(mode).toBeNull();
  });

  it('"Seguir sin bloqueo" unlocks and is remembered', async () => {
    device.hasLock = false;
    expect(await lock.start()).toBe('no-device-lock');
    expect(lock.continueWithoutLock()).toBe('unlocked');
    expect(mode).toBe('none');
    expect(await lock.start()).toBe('unlocked');
  });

  it('a failed or cancelled huella stays locked; a good one unlocks', async () => {
    mode = 'device';
    await lock.start();
    device.passes = false;
    expect(await lock.unlock()).toBe('locked');
    device.passes = true;
    expect(await lock.unlock()).toBe('unlocked');
  });

  it('relocks only after the configured time in the background (RF-LOCK-03)', async () => {
    mode = 'device';
    await lock.start();
    await lock.unlock();

    lock.wentToBackground();
    clock = 30_000;
    expect(await lock.cameToForeground()).toBe('unlocked');

    lock.wentToBackground();
    clock += 61_000;
    expect(await lock.cameToForeground()).toBe('locked');
  });

  it('the system prompt itself does not count as leaving the app', async () => {
    mode = 'device';
    relock = 0;
    await lock.start();
    let finish: (ok: boolean) => void = () => undefined;
    fakeDevice.authenticate = () => new Promise((resolve) => (finish = resolve));
    const unlocking = lock.unlock();
    lock.wentToBackground(); // the prompt sends the app to 'inactive'
    finish(true);
    expect(await unlocking).toBe('unlocked');
    expect(await lock.cameToForeground()).toBe('unlocked');
  });

  it('notices when the phone lock was removed while the app was away', async () => {
    mode = 'device';
    await lock.start();
    await lock.unlock();
    lock.wentToBackground();
    device.hasLock = false;
    expect(await lock.cameToForeground()).toBe('no-device-lock');
  });

  it('notifies subscribers on every change', async () => {
    const seen: string[] = [];
    lock.subscribe((s) => seen.push(s));
    await lock.start();
    await lock.enableDeviceLock();
    expect(seen).toEqual(['setup', 'unlocked']);
  });
});
