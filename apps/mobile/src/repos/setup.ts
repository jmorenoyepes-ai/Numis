import { categoryColors } from '@/theme/categoryColors';
import type { RepoContext } from './base';
import { deviceSettingsRepo } from './deviceSettings';
import { categoriesRepo, type NewCategory } from './categories';
import { pocketsRepo, type PocketRow } from './pockets';

/** Stored color of a palette entry (the light foreground; the app maps it back to the pair). */
const color = (id: string) => categoryColors.find((c) => c.id === id)?.light.fg ?? '#9A4322';

/** A suggested category: `icon` is a Phosphor icon name (docs/09 › Categorías sugeridas). */
export interface SuggestedCategory extends NewCategory {
  /** Stable key for the onboarding checklist. */
  key: string;
}

const suggest = (key: string, kind: NewCategory['kind'], name: string, icon: string, colorId: string): SuggestedCategory => ({
  key,
  kind,
  name,
  icon,
  color: color(colorId),
});

/** Categories offered (all checked) in onboarding (RF-CAT-02, HU-05). */
export const SUGGESTED_CATEGORIES: readonly SuggestedCategory[] = [
  suggest('comida', 'expense', 'Comida', 'ForkKnife', 'arcilla'),
  suggest('transporte', 'expense', 'Transporte', 'Bus', 'pizarra'),
  suggest('mercado', 'expense', 'Mercado', 'ShoppingCart', 'oliva'),
  suggest('antojos', 'expense', 'Antojos', 'Cookie', 'ocre'),
  suggest('hogar', 'expense', 'Hogar', 'House', 'arena'),
  suggest('servicios', 'expense', 'Servicios', 'Lightbulb', 'cobre'),
  suggest('salud', 'expense', 'Salud', 'FirstAidKit', 'ladrillo'),
  suggest('entretenimiento', 'expense', 'Entretenimiento', 'FilmSlate', 'ciruela'),
  suggest('ropa', 'expense', 'Ropa', 'TShirt', 'lavanda-gris'),
  suggest('educacion', 'expense', 'Educación', 'BookOpen', 'petroleo'),
  suggest('celular', 'expense', 'Celular e internet', 'DeviceMobile', 'salvia'),
  suggest('otros-gastos', 'expense', 'Otros', 'DotsThreeCircle', 'musgo'),
  suggest('salario', 'income', 'Salario', 'Briefcase', 'salvia'),
  suggest('ventas', 'income', 'Ventas', 'Storefront', 'oliva'),
  suggest('trabajos-extra', 'income', 'Trabajos extra', 'Laptop', 'petroleo'),
  suggest('regalos', 'income', 'Regalos', 'Gift', 'ciruela'),
  suggest('otros-ingresos', 'income', 'Otros ingresos', 'DotsThreeCircle', 'musgo'),
];

/** Created at the end of onboarding even if the user unchecked them (HU-04). */
export const ALWAYS_CREATED = ['otros-gastos', 'otros-ingresos'] as const;

export const DEFAULT_POCKET = { name: 'Efectivo', kind: 'cash', icon: 'Money', color: color('ocre') } as const;

export interface SetupInput {
  /** Categories to create: the suggested ones left checked plus any the user added. */
  categories: readonly NewCategory[];
  /** "¿Cuánto tienes ahora en efectivo?" (HU-06). Omit for "Después". */
  cash?: number;
}

/** Onboarding / account setup (RF-POCKET-02, RF-POCKET-03, RF-CAT-02). */
export const setupRepo = {
  /**
   * True only for a new account until it finishes onboarding. Signing in on another phone
   * never asks again: its data arrives with the sync (docs/06 › Primer inicio de sesión).
   */
  needsSetup(ctx: RepoContext): boolean {
    return deviceSettingsRepo.needsOnboarding(ctx.db);
  },

  /**
   * Creates the "Efectivo" pocket and the chosen categories. Safe to run twice (a retry
   * after closing the app halfway): what already exists by name is left as is.
   */
  finish(ctx: RepoContext, { categories, cash }: SetupInput): { pocket: PocketRow } {
    const existing = pocketsRepo.list(ctx, { includeArchived: true }).find((p) => p.kind === 'cash');
    let pocket = existing ?? pocketsRepo.create(ctx, { ...DEFAULT_POCKET, initial_balance: cash ?? 0 });
    if (existing && cash !== undefined) pocket = pocketsRepo.update(ctx, existing.id, { initial_balance: cash });

    for (const { kind, name, icon, color: c } of categories) {
      if (!categoriesRepo.nameTaken(ctx, kind, name)) categoriesRepo.create(ctx, { kind, name, icon, color: c });
    }
    // "Otros" always exists, chosen or not, for what fits nowhere else. It can be renamed.
    for (const key of ALWAYS_CREATED) {
      const other = SUGGESTED_CATEGORIES.find((s) => s.key === key);
      if (other && !categoriesRepo.nameTaken(ctx, other.kind, other.name)) {
        categoriesRepo.create(ctx, { kind: other.kind, name: other.name, icon: other.icon, color: other.color });
      }
    }
    deviceSettingsRepo.setNeedsOnboarding(ctx.db, false);
    return { pocket };
  },
};
