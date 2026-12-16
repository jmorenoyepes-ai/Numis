import { describe, expect, it } from 'vitest';
import { dailyReminderTimes, parseReminderTime, streakDays } from './habits';

const now = new Date(2026, 11, 16, 18, 30); // Wed 16 Dec 2026, 18:30

describe('streakDays (RF-NOTIF-05)', () => {
  it('counts days in a row ending today', () => {
    expect(streakDays(['2026-12-14', '2026-12-15', '2026-12-16'], now)).toBe(3);
  });

  it('keeps yesterday’s streak while today has nothing yet', () => {
    expect(streakDays(['2026-12-14', '2026-12-15'], now)).toBe(2);
  });

  it('a missing day breaks it, and no days is 0', () => {
    expect(streakDays(['2026-12-12', '2026-12-13', '2026-12-15', '2026-12-16'], now)).toBe(2);
    expect(streakDays(['2026-12-14'], now)).toBe(0);
    expect(streakDays([], now)).toBe(0);
  });

  it('crosses months and years', () => {
    const days = ['2026-12-30', '2026-12-31', '2027-01-01'];
    expect(streakDays(days, new Date(2027, 0, 1, 9))).toBe(3);
  });
});

describe('daily reminder (RF-NOTIF-01)', () => {
  it('parses "HH:MM" and rejects anything else', () => {
    expect(parseReminderTime('20:00')).toBe(1200);
    expect(parseReminderTime('07:05')).toBe(425);
    expect(parseReminderTime('24:00')).toBeNull();
    expect(parseReminderTime('8:00')).toBeNull();
    expect(parseReminderTime(undefined)).toBeNull();
  });

  it('includes today when the time hasn’t passed and nothing was registered', () => {
    const times = dailyReminderTimes(20 * 60, now, false, 3);
    expect(times).toEqual([new Date(2026, 11, 16, 20), new Date(2026, 11, 17, 20), new Date(2026, 11, 18, 20)]);
  });

  it('skips today if something was registered or the time already passed', () => {
    expect(dailyReminderTimes(20 * 60, now, true, 2)).toEqual([new Date(2026, 11, 17, 20)]);
    expect(dailyReminderTimes(8 * 60, now, false, 2)).toEqual([new Date(2026, 11, 17, 8)]);
  });
});
