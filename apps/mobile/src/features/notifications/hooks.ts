import { useEffect, useMemo } from 'react';
import { useLocalData, useLocalQuery, useLocalWrite, useRepoContext } from '@/features/data/useLocalData';
import { GOAL_NOTICE_PREFIX, goalNoticesEnabled, planGoalNotices } from '@/features/goals/reminders';
import { goalsOverview } from '@/features/goals/service';
import { DAILY_REMINDER_PREFIX, habitFor, planDailyReminder } from '@/features/habits/service';
import { deviceNotifier, listenNoticeTaps, requestNotificationPermission } from '@/lib/notifications';
import { profilesRepo } from '@/repos/profiles';
import { applyNotices, dailyReminderMinutes, noticeEnabled, noticesKey, type NoticeKind, type PlannedNotice } from './notices';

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
 * Keeps every local notice up to date: goal notices (RF-NOTIF-03) and the daily reminder
 * (RF-NOTIF-01). Mount it once in the root layout, next to `startSync`: it runs again
 * after every local write or sync. `onOpen` receives the route of a tapped notice
 * (e.g. `router.push`), which may be pocket mode.
 */
export function useLocalNotifications(onOpen?: (url: string) => void) {
  const ctx = useRepoContext();
  const version = useLocalData((s) => s.version);

  useEffect(() => {
    if (!ctx) return;
    const now = new Date();
    const prefs = profilesRepo.get(ctx.db, ctx.userId)?.prefs;
    keepScheduled(GOAL_NOTICE_PREFIX, goalNoticesEnabled(prefs) ? planGoalNotices(goalsOverview(ctx, now).goals, now) : []);
    keepScheduled(DAILY_REMINDER_PREFIX, planDailyReminder(prefs, habitFor(ctx, now), now));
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
      /** "HH:MM" or null when the daily reminder is off. */
      reminderTime: dailyReminderMinutes(prefs) === null ? null : (prefs?.reminder_time as string),
      setEnabled: (kind: NoticeKind, enabled: boolean) => {
        const current = (typeof prefs?.notifications === 'object' && prefs.notifications) || {};
        write((ctx) => profilesRepo.updatePrefs(ctx.db, ctx.userId, { notifications: { ...current, [kind]: enabled } }));
        if (enabled) void requestNotificationPermission();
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
