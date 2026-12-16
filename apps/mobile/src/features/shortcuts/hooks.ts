import { useEffect } from 'react';
import { useLocalQuery } from '@/features/data/useLocalData';
import { favoritesList } from '@/features/favorites/service';
import { listenQuickActions, publishQuickActions } from '@/lib/quickActions';
import { quickActionItems, widgetState } from './service';

/**
 * Keeps the icon's quick actions in step with the favorites and sends the tapped ones to
 * `onOpen` (e.g. `router.push`). Mount it once in the root layout. The route is the pocket
 * mode one: its screen decides with `entryTarget` whether to show quick add, pocket mode
 * or the lock.
 */
export function useQuickActions(onOpen: (href: string) => void) {
  const items = useLocalQuery((ctx) => quickActionItems(favoritesList(ctx)), []);
  const key = JSON.stringify(items);
  useEffect(() => {
    if (items) void publishQuickActions(items);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- publish again only when the items change (`key`)
  }, [key]);
  useEffect(() => listenQuickActions(onOpen), [onOpen]);
}

/** Buttons and favorites for the Android widget (HU-43). No amounts. */
export function useWidgetState() {
  return useLocalQuery((ctx) => widgetState(favoritesList(ctx)), []);
}
