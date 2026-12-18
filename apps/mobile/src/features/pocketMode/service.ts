import { favoritesList, registerFavorite } from '@/features/favorites/service';
import type { LockStatus } from '@/features/lock/policy';
import { quickAddDefaults, saveQuickAdd, type MovementKind, type QuickAddInput } from '@/features/transactions/service';
import type { RepoContext } from '@/repos';

/*
 * Modo bolsillo (RF-LOCK-06, HU-42; docs/08): "se puede escribir, no se puede leer".
 * Entered from an icon quick action, the widget or the daily reminder while the app is
 * locked. It shows names (categories, pockets, favorites) but no amount that already exists:
 * no balances, no history, no goals. Saving never unlocks the app.
 */

/** What a shortcut, the widget or a notice asks for. */
export type EntryIntent = { kind: 'new'; type: MovementKind } | { kind: 'favorite'; id: string };

/** The isolated route of pocket mode (outside the `(app)` group: no tabs, no navigation). */
export const POCKET_MODE_ROUTE = '/bolsillo/registro';

/** Route for an intent: `/bolsillo/registro?type=expense` or `?favorite=<id>`. */
export function entryHref(intent: EntryIntent): string {
  return intent.kind === 'new'
    ? `${POCKET_MODE_ROUTE}?type=${intent.type}`
    : `${POCKET_MODE_ROUTE}?favorite=${encodeURIComponent(intent.id)}`;
}

/** "Registro por voz" (HU-80): same lock rules as pocket mode, so it lives next to it. */
export const VOICE_ROUTE = '/bolsillo/voz';

/** `/bolsillo/voz?from=widget`; with `text` it saves what was said without listening (Siri, a link). */
export function voiceHref(from: 'widget' | 'shortcut', text?: string): string {
  const query = `from=${from}` + (text ? `&texto=${encodeURIComponent(text)}` : '');
  return `${VOICE_ROUTE}?${query}`;
}

/** What the voice screen already understood, so "Completar a mano" doesn't start from $ 0. */
export interface EntryPrefill {
  amount: number | null;
  categoryId: string | null;
  note: string | null;
}

/** `/bolsillo/registro?type=expense&monto=20000&categoria=<id>&nota=Almuerzo` (only what is known). */
export function prefilledEntryHref(type: MovementKind, prefill: EntryPrefill): string {
  const query = [`type=${type}`];
  if (prefill.amount !== null && prefill.amount > 0) query.push(`monto=${prefill.amount}`);
  if (prefill.categoryId) query.push(`categoria=${encodeURIComponent(prefill.categoryId)}`);
  if (prefill.note) query.push(`nota=${encodeURIComponent(prefill.note)}`);
  return `${POCKET_MODE_ROUTE}?${query.join('&')}`;
}

/** Reads that prefill back. A bad amount is ignored (whole positive pesos, max 10 digits). */
export function parsePrefill(params: {
  monto?: string | string[];
  categoria?: string | string[];
  nota?: string | string[];
}): EntryPrefill {
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || null;
  const raw = one(params.monto);
  const amount = raw && /^[1-9]\d{0,9}$/.test(raw) ? Number(raw) : null;
  return { amount, categoryId: one(params.categoria), note: one(params.nota)?.slice(0, 140) ?? null };
}

/** Reads the params of that route (what expo-router gives the screen). Null if they make no sense. */
export function parseEntry(params: { type?: string | string[]; favorite?: string | string[] }): EntryIntent | null {
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const favorite = one(params.favorite);
  if (favorite) return { kind: 'favorite', id: favorite };
  const type = one(params.type);
  if (type === 'expense' || type === 'income') return { kind: 'new', type };
  return null;
}

/**
 * Where an entry goes:
 * - `quick-add`: the app is open (or has no lock) → the normal quick-add sheet.
 * - `pocket-mode`: locked and pocket mode on → register without unlocking.
 * - `unlock-first`: locked with pocket mode off, or the lock isn't set up yet.
 */
export type EntryTarget = 'quick-add' | 'pocket-mode' | 'unlock-first';

export function entryTarget(lock: LockStatus, pocketModeEnabled: boolean): EntryTarget {
  if (lock === 'unlocked' || lock === 'no-device-lock') return 'quick-add';
  if (lock === 'locked' && pocketModeEnabled) return 'pocket-mode';
  return 'unlock-first';
}

type Named = { id: string; name: string; icon: string; color: string };

/** What the pocket mode screen may show: names only, never an amount. */
export interface PocketModeOptions {
  categories: Named[];
  /** The 6 chips, most used first. */
  topCategoryIds: string[];
  pockets: Named[];
  /**
   * Usable favorites of this kind, with their fixed price: it is what the user set for the
   * shortcut, not a balance, so it may show while locked (docs/08).
   */
  favorites: { id: string; label: string; type: MovementKind; amount: number }[];
  last: { categoryId: string | null; pocketId: string | null };
}

const named = (r: Named): Named => ({ id: r.id, name: r.name, icon: r.icon, color: r.color });

export function pocketModeOptions(ctx: RepoContext, type: MovementKind): PocketModeOptions {
  const d = quickAddDefaults(ctx, type);
  return {
    categories: d.categories.map(named),
    topCategoryIds: d.topCategories.map((c) => c.id),
    pockets: d.pockets.map(named),
    favorites: favoritesList(ctx)
      .filter((f) => f.usable && f.type === type)
      .map((f) => ({ id: f.id, label: f.label, type: f.type, amount: f.amount })),
    last: d.last,
  };
}

/** Saves what was typed in pocket mode. The text only repeats what the user just typed. */
export function savePocketMode(ctx: RepoContext, input: Omit<QuickAddInput, 'source' | 'occurredAt'>) {
  return saveQuickAdd(ctx, { ...input, source: 'pocket_mode' });
}

/** A favorite from a shortcut or the widget while locked. */
export function registerFavoriteInPocketMode(ctx: RepoContext, id: string) {
  return registerFavorite(ctx, id, 'pocket_mode');
}
