import type { FavoriteView } from '@/features/favorites/service';
import { entryHref, type EntryIntent } from '@/features/pocketMode/service';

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

/** "Nuevo gasto", "Nuevo ingreso" and the first 2 favorites (RF-FAST-02). */
export function quickActionItems(favorites: readonly FavoriteView[]): ShortcutItem[] {
  return [
    { id: 'new-expense', title: 'Nuevo gasto', href: entryHref(NEW_EXPENSE) },
    { id: 'new-income', title: 'Nuevo ingreso', href: entryHref(NEW_INCOME) },
    ...firstFavorites(favorites, 2).map((f) => ({
      id: `favorite:${f.id}`,
      title: f.label,
      href: entryHref({ kind: 'favorite', id: f.id }),
    })),
  ];
}

/** What the Android widget draws: the two buttons and up to 4 favorites. Never balances. */
export interface WidgetState {
  buttons: ShortcutItem[];
  favorites: ShortcutItem[];
}

export function widgetState(favorites: readonly FavoriteView[]): WidgetState {
  return {
    buttons: [
      { id: 'new-expense', title: 'Gasto', href: entryHref(NEW_EXPENSE) },
      { id: 'new-income', title: 'Ingreso', href: entryHref(NEW_INCOME) },
    ],
    favorites: firstFavorites(favorites, 4).map((f) => ({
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
