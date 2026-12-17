import { Platform } from 'react-native';
import type { Notifier, PlannedNotice } from '@/features/notifications/notices';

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

const CHANNEL_ID = 'recordatorios';
let channelReady = false;
let handlerReady = false;

async function ensureChannel(n: NotificationsModule) {
  if (channelReady || Platform.OS !== 'android') return;
  await n.setNotificationChannelAsync(CHANNEL_ID, { name: 'Recordatorios y metas', importance: n.AndroidImportance.HIGH });
  channelReady = true;
}

/**
 * Call it when the app opens, before anything asks for permission:
 * - Android 13+ only shows the permission prompt once a channel exists, so without this the
 *   "Permitir" of Ajustes › Notificaciones never appeared and nothing was allowed.
 * - Without a handler, a notice that arrives with the app open (the budget alert, which goes
 *   out right after an expense) is dropped silently.
 */
export async function prepareNotifications(): Promise<void> {
  try {
    const n = await load();
    if (!n) return;
    if (!handlerReady) {
      n.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowBanner: true,
          shouldShowList: true,
          shouldPlaySound: true,
          shouldSetBadge: false,
        }),
      });
      handlerReady = true;
    }
    await ensureChannel(n);
  } catch {
    // The app keeps working without notices.
  }
}

/** Asks for permission (call it when the user does something that needs notices, e.g. a goal with date). */
export async function requestNotificationPermission(): Promise<boolean> {
  try {
    const n = await load();
    if (!n) return false;
    await ensureChannel(n);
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
      content: { title: notice.title, body: notice.body, data: notice.url ? { url: notice.url } : {} },
      trigger: { type: n.SchedulableTriggerInputTypes.DATE, date: notice.at, channelId: CHANNEL_ID },
    });
  },
};

/**
 * Calls `onUrl` with the deep link of a tapped notice (e.g. the daily reminder opens pocket
 * mode, docs/08). Also handles the tap that opened the app. Returns the cleanup.
 */
export function listenNoticeTaps(onUrl: (url: string) => void): () => void {
  let stopped = false;
  let remove: (() => void) | null = null;
  const urlOf = (data: unknown) => {
    const url = (data as { url?: unknown } | null)?.url;
    return typeof url === 'string' ? url : null;
  };
  void load().then(async (n) => {
    if (!n || stopped) return;
    const opening = await n.getLastNotificationResponseAsync().catch(() => null);
    const first = urlOf(opening?.notification.request.content.data);
    if (first && !stopped) onUrl(first);
    const sub = n.addNotificationResponseReceivedListener((response) => {
      const url = urlOf(response.notification.request.content.data);
      if (url) onUrl(url);
    });
    remove = () => sub.remove();
    if (stopped) remove();
  });
  return () => {
    stopped = true;
    remove?.();
  };
}
