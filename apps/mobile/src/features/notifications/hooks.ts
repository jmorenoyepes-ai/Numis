import { useEffect, useMemo } from 'react';
import {
  useLocalData,
  useLocalQuery,
  useLocalWrite,
  useRepoContext,
} from '@/features/data/useLocalData';
import {
  GOAL_NOTICE_PREFIX,
  goalNoticesEnabled,
  goalsToCelebrate,
  planGoalNotices,
} from '@/features/goals/reminders';
import { notifyNow } from '@/features/smart/hooks';
import { deviceSettingsRepo } from '@/repos/deviceSettings';
import { goalsOverview } from '@/features/goals/service';
import { DAILY_REMINDER_PREFIX, habitFor, planDailyReminder } from '@/features/habits/service';
import {
  deviceNotifier,
  listenNoticeTaps,
  requestNotificationPermission,
  prepareNotifications,
} from '@/lib/notifications';
import { profilesRepo } from '@/repos/profiles';
import { ANT_NOTICE_PREFIX, antWeek, planAntNotices } from '@/features/smart/service';
import {
  applyNotices,
  dailyReminderMinutes,
  noticeEnabled,
  noticesKey,
  type NoticeKind,
  type PlannedNotice,
} from './notices';

const lastApplied = new Map<string, string>();

function keepScheduled(prefix: string, notices: PlannedNotice[]) {
  const key = noticesKey(notices);
  if (lastApplied.get(prefix) === key) return;
  void applyNotices(deviceNotifier, prefix, notices)
    .then((applied) => {
      if (applied) lastApplied.set(prefix, key);
    })
    .catch(() => undefined); // notices are a nice-to-have: never break the app for them
}

/**
 * Keeps every local notice up to date: goal notices (RF-NOTIF-03), the daily reminder
 * (RF-NOTIF-01) and the weekly ant summary (RF-NOTIF-04). Mount it once in the root layout, next to `startSync`: it runs again
 * after every local write or sync. `onOpen` receives the route of a tapped notice
 * (e.g. `router.push`), which may be pocket mode.
 */
export function useLocalNotifications(onOpen?: (url: string) => void) {
  const ctx = useRepoContext();
  const version = useLocalData((s) => s.version);

  // Handler + Android channel before any permission prompt or scheduled notice.
  useEffect(() => {
    void prepareNotifications();
  }, []);

  useEffect(() => {
    if (!ctx) return;
    const now = new Date();
    const prefs = profilesRepo.get(ctx.db, ctx.userId)?.prefs;
    const goals = goalsOverview(ctx, now).goals;
    keepScheduled(GOAL_NOTICE_PREFIX, goalNoticesEnabled(prefs) ? planGoalNotices(goals, now) : []);
    // "¡Cumpliste tu meta!" (RF-NOTIF-03): after a deposit here, a round-up or a sync from the other phone.
    const done = goalsToCelebrate(
      goals,
      deviceSettingsRepo.celebratedGoals(ctx.db, ctx.userId),
      now,
    );
    deviceSettingsRepo.setCelebratedGoals(ctx.db, ctx.userId, done.celebrated);
    if (goalNoticesEnabled(prefs)) done.notices.forEach(notifyNow);
    keepScheduled(DAILY_REMINDER_PREFIX, planDailyReminder(prefs, habitFor(ctx, now), now));
    // Sunday 7 p. m. ant summary (RF-NOTIF-04), only for weeks that have small expenses.
    keepScheduled(
      ANT_NOTICE_PREFIX,
      noticeEnabled(prefs, 'ant_weekly') && antWeek(ctx, now).count > 0 ? planAntNotices(now) : [],
    );
  }, [ctx, version]);

  useEffect(() => (onOpen ? listenNoticeTaps(onOpen) : undefined), [onOpen]);
}

/** Streak for Inicio ("🔥 5 días", RF-NOTIF-05) and whether something was registered today. */
export function useHabit() {
  return useLocalQuery((ctx) => habitFor(ctx, new Date()), []);
}

/** Ajustes › Notificaciones (RF-NOTIF-06): each kind on/off and the reminder time. Synced between phones. */
export function useNotificationPrefs() {
  const prefs = useLocalQuery((ctx) => profilesRepo.get(ctx.db, ctx.userId)?.prefs ?? {}, []);
  const write = useLocalWrite();
  return useMemo(
    () => ({
      ready: prefs !== undefined,
      goals: noticeEnabled(prefs, 'goals'),
      /** Budget alerts at 80 % and 100 % (RF-NOTIF-02). */
      budgets: noticeEnabled(prefs, 'budgets'),
      /** Sunday ant summary (RF-NOTIF-04). */
      antWeekly: noticeEnabled(prefs, 'ant_weekly'),
      /** Emails on incomes and recurring charges (HU-91). */
      email: noticeEnabled(prefs, 'email'),
      /** "HH:MM" or null when the daily reminder is off. */
      reminderTime: dailyReminderMinutes(prefs) === null ? null : (prefs?.reminder_time as string),
      setEnabled: (kind: NoticeKind, enabled: boolean) => {
        const current = (typeof prefs?.notifications === 'object' && prefs.notifications) || {};
        write((ctx) =>
          profilesRepo.updatePrefs(ctx.db, ctx.userId, {
            notifications: { ...current, [kind]: enabled },
          }),
        );
        if (enabled && kind !== 'email') void requestNotificationPermission();
      },
      /** "20:00" turns the reminder on at that time; null turns it off. */
      setReminderTime: (time: string | null) => {
        const current = (typeof prefs?.notifications === 'object' && prefs.notifications) || {};
        write((ctx) =>
          profilesRepo.updatePrefs(ctx.db, ctx.userId, {
            reminder_time: time ?? undefined,
            notifications: { ...current, daily_reminder: time !== null },
          }),
        );
        if (time !== null) void requestNotificationPermission();
      },
    }),
    [prefs, write],
  );
}
