import * as QuickActions from 'expo-quick-actions';
import type { ShortcutItem } from '@/features/shortcuts/service';

/*
 * Icon quick actions with expo-quick-actions. They need the APK / a dev build: in Expo Go
 * the native module isn't there and every call does nothing (it never fails).
 */

/** Publishes the actions shown when the icon is long-pressed. */
export async function publishQuickActions(items: readonly ShortcutItem[]): Promise<void> {
  try {
    if (!(await QuickActions.isSupported())) return;
    await QuickActions.setItems(
      items.map((item) => ({
        id: item.id,
        title: item.title,
        icon: item.id.startsWith('favorite:') ? 'favorite' : 'add',
        params: { href: item.href },
      })),
    );
  } catch {
    // shortcuts are a nice-to-have: never break the app for them
  }
}

const hrefOf = (action: QuickActions.Action | undefined) => {
  const href = action?.params?.href;
  return typeof href === 'string' ? href : null;
};

/** Calls `onOpen` with the route of the action that opened the app and of later ones. */
export function listenQuickActions(onOpen: (href: string) => void): () => void {
  const first = hrefOf(QuickActions.initial);
  if (first) onOpen(first);
  const sub = QuickActions.addListener((action) => {
    const href = hrefOf(action);
    if (href) onOpen(href);
  });
  return () => sub.remove();
}
