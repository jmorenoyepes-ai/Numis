import type { FavoriteView } from '@/features/favorites/service';
import { entryHref, voiceHref, type EntryIntent } from '@/features/pocketMode/service';

/*
 * Ways in without opening the app first: the icon's quick actions (RF-FAST-02, HU-41) and
 * the Android widget (RF-FAST-03, HU-43). Both lead to the same entries as pocket mode
 * (docs/08) and never show an amount that already exists.
 */

export interface ShortcutItem {
  id: string;
  title: string;
  /** Route to open: decided by `entryTarget` (quick add, pocket mode or unlock first). */
  href: string;
}

const NEW_EXPENSE: EntryIntent = { kind: 'new', type: 'expense' };
const NEW_INCOME: EntryIntent = { kind: 'new', type: 'income' };

/** Usable favorites, at most `max`, in the user's order. */
const firstFavorites = (favorites: readonly FavoriteView[], max: number) =>
  favorites.filter((f) => f.usable).slice(0, max);

/** "Nuevo gasto", "Nuevo ingreso", "Registrar por voz" (HU-80) and the first favorite (RF-FAST-02): launchers show about 4. */
export function quickActionItems(favorites: readonly FavoriteView[]): ShortcutItem[] {
  return [
    { id: 'new-expense', title: 'Nuevo gasto', href: entryHref(NEW_EXPENSE) },
    { id: 'new-income', title: 'Nuevo ingreso', href: entryHref(NEW_INCOME) },
    { id: 'voice', title: 'Registrar por voz', href: voiceHref('shortcut') },
    ...firstFavorites(favorites, 1).map((f) => ({
      id: `favorite:${f.id}`,
      title: f.label,
      href: entryHref({ kind: 'favorite', id: f.id }),
    })),
  ];
}

/** What the Android widget draws: Gasto, Ingreso and the first favorite on top, and the long microphone button below. Never balances. */
export interface WidgetState {
  buttons: ShortcutItem[];
  /** The microphone button (HU-80): listens, saves and goes back to the home screen. */
  voice: ShortcutItem;
  favorites: ShortcutItem[];
}

export function widgetState(favorites: readonly FavoriteView[]): WidgetState {
  return {
    buttons: [
      { id: 'new-expense', title: 'Gasto', href: entryHref(NEW_EXPENSE) },
      { id: 'new-income', title: 'Ingreso', href: entryHref(NEW_INCOME) },
    ],
    voice: { id: 'voice', title: 'Registrar por voz', href: voiceHref('widget') },
    favorites: firstFavorites(favorites, 1).map((f) => ({
      id: `favorite:${f.id}`,
      title: f.label,
      href: entryHref({ kind: 'favorite', id: f.id }),
    })),
  };
}

/** Link the widget opens: `/bolsillo/registro?type=expense` → `numis://bolsillo/registro?type=expense`. */
export function deepLink(href: string): string {
  return `numis://${href.replace(/^\//, '')}`;
}
