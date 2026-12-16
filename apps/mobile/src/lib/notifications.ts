import { Platform } from 'react-native';
import type { Notifier, PlannedNotice } from '@/features/goals/reminders';

/*
 * Local notifications with expo-notifications. They work in Expo Go (only remote push
 * doesn't, and Numis doesn't use it). The module is loaded on first use and every call is
 * protected: if the phone can't show notifications, the app keeps working without them.
 */

type NotificationsModule = typeof import('expo-notifications');
let loaded: Promise<NotificationsModule | null> | null = null;

function load(): Promise<NotificationsModule | null> {
  loaded ??= import('expo-notifications').then(
    (module) => module,
    () => null,
  );
  return loaded;
}

const CHANNEL_ID = 'metas';
let channelReady = false;

async function ensureChannel(n: NotificationsModule) {
  if (channelReady || Platform.OS !== 'android') return;
  await n.setNotificationChannelAsync(CHANNEL_ID, { name: 'Metas', importance: n.AndroidImportance.DEFAULT });
  channelReady = true;
}

/** Asks for permission (call it when the user does something that needs notices, e.g. a goal with date). */
export async function requestNotificationPermission(): Promise<boolean> {
  try {
    const n = await load();
    if (!n) return false;
    const current = await n.getPermissionsAsync();
    if (current.granted) return true;
    if (!current.canAskAgain) return false;
    return (await n.requestPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

export const deviceNotifier: Notifier = {
  async allowed() {
    try {
      const n = await load();
      return n ? (await n.getPermissionsAsync()).granted : false;
    } catch {
      return false;
    }
  },
  async scheduledIds(prefix) {
    const n = await load();
    if (!n) return [];
    return (await n.getAllScheduledNotificationsAsync()).map((r) => r.identifier).filter((id) => id.startsWith(prefix));
  },
  async cancel(id) {
    const n = await load();
    if (n) await n.cancelScheduledNotificationAsync(id);
  },
  async schedule(notice: PlannedNotice) {
    const n = await load();
    if (!n) return;
    await ensureChannel(n);
    await n.scheduleNotificationAsync({
      identifier: notice.id,
      content: { title: notice.title, body: notice.body },
      trigger: { type: n.SchedulableTriggerInputTypes.DATE, date: notice.at, channelId: CHANNEL_ID },
    });
  },
};
