import { newId } from '@numis/shared';
import { beforeEach, describe, expect, it } from 'vitest';
import { createTestDb } from '@/db/testing/node-sqlite';
import { applyNotices, dailyReminderMinutes, noticeEnabled, type Notifier, type PlannedNotice } from '@/features/notifications/notices';
import { categoriesRepo, pocketsRepo, transactionsRepo, type RepoContext } from '@/repos';
import { profilesRepo } from '@/repos/profiles';
import { DAILY_REMINDER_PREFIX, DAILY_REMINDER_URL, habitFor, planDailyReminder } from './service';

let ctx: RepoContext;
let clock: Date;
let pocketId: string;
let categoryId: string;
/** Writes an expense down at a local day and hour (what counts is when it was written). */
const registerOn = (day: number, hour = 12, extra: { source?: 'recurring' } = {}) => {
  clock = new Date(2026, 11, day, hour);
  return transactionsRepo.create(ctx, { type: 'expense', amount: 1_000, pocket_id: pocketId, category_id: categoryId, ...extra });
};

beforeEach(async () => {
  clock = new Date(2026, 11, 1, 9);
  ctx = { db: await createTestDb(), userId: newId(), now: () => clock };
  pocketId = pocketsRepo.create(ctx, { name: 'Efectivo', kind: 'cash', icon: 'Money', color: '#8A5A14' }).id;
  categoryId = categoriesRepo.create(ctx, { name: 'Comida', kind: 'expense', icon: 'ForkKnife', color: '#B5562F' }).id;
});

describe('rachas (RF-NOTIF-05)', () => {
  it('counts days in a row registering, by the local day it was written down', () => {
    registerOn(13);
    registerOn(14, 23);
    registerOn(15, 0);
    registerOn(15, 18);
    const today = new Date(2026, 11, 16, 8);
    expect(habitFor(ctx, today)).toEqual({ streak: 3, registeredToday: false }); // today isn't lost yet
    registerOn(16, 9);
    expect(habitFor(ctx, new Date(2026, 11, 16, 10))).toEqual({ streak: 4, registeredToday: true });
  });

  it('deleted movements and the ones the app creates by itself don\'t count', () => {
    const tx = registerOn(15);
    transactionsRepo.remove(ctx, tx.id);
    registerOn(16, 7, { source: 'recurring' });
    expect(habitFor(ctx, new Date(2026, 11, 16, 10))).toEqual({ streak: 0, registeredToday: false });
  });
});

describe('recordatorio diario (RF-NOTIF-01, RF-NOTIF-06)', () => {
  const now = new Date(2026, 11, 16, 18);

  it('is off until the user picks a time, and can be turned off', () => {
    expect(dailyReminderMinutes({})).toBeNull();
    expect(dailyReminderMinutes({ reminder_time: '20:00' })).toBe(1200);
    expect(dailyReminderMinutes({ reminder_time: '20:00', notifications: { daily_reminder: false } })).toBeNull();
    expect(noticeEnabled({ notifications: { daily_reminder: false } }, 'goals')).toBe(true);
  });

  it('asks every day at the time, not today if something was registered, and opens pocket mode', () => {
    const plan = planDailyReminder({ reminder_time: '20:00' }, { streak: 0, registeredToday: false }, now);
    expect(plan).toHaveLength(14);
    expect(plan[0]).toEqual({
      id: `${DAILY_REMINDER_PREFIX}2026-12-16`,
      at: new Date(2026, 11, 16, 20),
      title: '¿Ya anotaste lo de hoy?',
      body: 'Anótalo en segundos.',
      url: DAILY_REMINDER_URL,
    });
    const registered = planDailyReminder({ reminder_time: '20:00' }, { streak: 1, registeredToday: true }, now);
    expect(registered[0]?.at).toEqual(new Date(2026, 11, 17, 20));
  });

  it('replaces only its own notices', async () => {
    const scheduled = new Map<string, PlannedNotice>([['numis-goal:x:expired', { id: 'numis-goal:x:expired', at: now, title: '', body: '' }]]);
    const notifier: Notifier = {
      allowed: async () => true,
      scheduledIds: async (prefix) => [...scheduled.keys()].filter((id) => id.startsWith(prefix)),
      cancel: async (id) => void scheduled.delete(id),
      schedule: async (n) => void scheduled.set(n.id, n),
    };
    const plan = planDailyReminder({ reminder_time: '07:30' }, { streak: 0, registeredToday: false }, now);
    await applyNotices(notifier, DAILY_REMINDER_PREFIX, plan);
    await applyNotices(notifier, DAILY_REMINDER_PREFIX, plan.slice(0, 2));
    expect([...scheduled.keys()]).toEqual(['numis-goal:x:expired', ...plan.slice(0, 2).map((n) => n.id)]);
  });

  it('preferences travel between phones: saving marks the profile for sync', () => {
    const userId = ctx.userId;
    profilesRepo.saveFromServer(ctx.db, {
      id: userId,
      username: 'caro',
      display_name: 'Caro',
      avatar_color: '#B5562F',
      prefs: { theme: 'dark' },
      created_at: '2026-12-01T00:00:00.000Z',
      updated_at: '2026-12-01T00:00:00.000Z',
      server_version: 1,
    });
    const row = profilesRepo.updatePrefs(ctx.db, userId, { reminder_time: '20:00', notifications: { daily_reminder: true } }, now);
    expect(row).toMatchObject({ sync_status: 'pending', local_version: 1, updated_at: now.toISOString() });
    expect(row.prefs).toEqual({ theme: 'dark', reminder_time: '20:00', notifications: { daily_reminder: true } });
    expect(profilesRepo.updatePrefs(ctx.db, userId, { reminder_time: undefined }, now).prefs).not.toHaveProperty('reminder_time');
  });
});
