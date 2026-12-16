import { z } from 'zod';
import type { SyncTable } from './api';
import {
  budgetSchema,
  categorySchema,
  goalSchema,
  id,
  isoDateTime,
  pocketSchema,
  quickTemplateSchema,
  recurringRuleSchema,
  transactionSchema,
} from './entities';

/**
 * What a phone may send for its profile in a push: only the editable fields travel.
 * The username is chosen at signup and never changes through the sync (docs/06).
 */
export const profileSyncRowSchema = z.object({
  id,
  display_name: z.string().trim().min(1).max(40),
  avatar_color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  prefs: z.record(z.string(), z.unknown()),
  updated_at: isoDateTime,
});

/**
 * Schema of a pushed row, per table (docs/06 › Regla del push, paso 1). Parsing also drops
 * the phone-only columns (`sync_status`, `local_version`), so only server columns travel on.
 */
export const syncRowSchemas = {
  profiles: profileSyncRowSchema,
  pockets: pocketSchema,
  categories: categorySchema,
  goals: goalSchema,
  recurring_rules: recurringRuleSchema,
  quick_templates: quickTemplateSchema,
  budgets: budgetSchema,
  transactions: transactionSchema,
} satisfies Record<SyncTable, z.ZodType>;
