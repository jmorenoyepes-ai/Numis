import { z } from 'zod';
import { MAX_AMOUNT } from '../money';

/**
 * Row schemas shared by the app (SQLite) and the API (Postgres).
 * Field names are snake_case because they travel as database rows in the sync (docs/05, docs/07).
 */

export const id = z.uuid();
export const isoDateTime = z.iso.datetime({ offset: false });
export const calendarDate = z.iso.date();
export const amount = z.int().positive().max(MAX_AMOUNT);
const optionalAmount = z.int().min(0).max(MAX_AMOUNT);

/** Columns every synced table has. `server_version` is assigned by the server. */
export const syncedRowBase = z.object({
  id,
  user_id: id,
  created_at: isoDateTime,
  updated_at: isoDateTime,
  deleted_at: isoDateTime.nullable(),
  server_version: z.int().nullable().optional(),
});

const name = z.string().trim().min(1).max(40);
const icon = z.string().min(1).max(40);
const color = z.string().regex(/^#[0-9A-Fa-f]{6}$/);

export const pocketKind = z.enum(['cash', 'bank', 'digital_wallet', 'other']);
export const pocketSchema = syncedRowBase.extend({
  name,
  kind: pocketKind,
  icon,
  color,
  initial_balance: optionalAmount,
  include_in_total: z.boolean(),
  sort_order: z.int(),
  archived_at: isoDateTime.nullable(),
  // Simulated bank connection (HU-92). Only the API sets it, after the email code; never the full number.
  bank_name: z.string().min(1).max(40).nullable().default(null),
  account_mask: z.string().regex(/^•••• \d{4}$/).nullable().default(null),
  linked_at: isoDateTime.nullable().default(null),
});
export type Pocket = z.infer<typeof pocketSchema>;

export const categoryKind = z.enum(['income', 'expense']);
export const categorySchema = syncedRowBase.extend({
  name,
  kind: categoryKind,
  icon,
  color,
  sort_order: z.int(),
  archived_at: isoDateTime.nullable(),
});
export type Category = z.infer<typeof categorySchema>;

export const goalSchema = syncedRowBase.extend({
  name,
  purpose: z.string().trim().max(140).nullable(),
  target_amount: amount,
  deadline: calendarDate.nullable(),
  icon,
  color,
  archived_at: isoDateTime.nullable(),
});
export type Goal = z.infer<typeof goalSchema>;

export const transactionType = z.enum([
  'expense',
  'income',
  'transfer',
  'goal_deposit',
  'goal_withdrawal',
]);
export type TransactionType = z.infer<typeof transactionType>;

export const transactionSource = z.enum([
  'manual',
  'quick_template',
  'shortcut',
  'pocket_mode',
  'widget',
  'voice',
  'roundup',
  'recurring',
]);

/**
 * A transaction. Which optional columns are required depends on `type` (docs/05 › transactions).
 */
export const transactionSchema = syncedRowBase
  .extend({
    type: transactionType,
    amount,
    pocket_id: id,
    to_pocket_id: id.nullable(),
    category_id: id.nullable(),
    goal_id: id.nullable(),
    note: z.string().trim().max(140).nullable(),
    occurred_at: isoDateTime,
    source: transactionSource,
    recurring_rule_id: id.nullable(),
  })
  .superRefine((tx, ctx) => {
    const issue = (path: string, message: string) =>
      ctx.addIssue({ code: 'custom', path: [path], message });

    const isMovement = tx.type === 'expense' || tx.type === 'income';
    const isGoal = tx.type === 'goal_deposit' || tx.type === 'goal_withdrawal';

    if (isMovement && tx.category_id === null) issue('category_id', 'Requerida en ingresos y gastos');
    if (!isMovement && tx.category_id !== null) issue('category_id', 'Solo aplica a ingresos y gastos');

    if (tx.type === 'transfer') {
      if (tx.to_pocket_id === null) issue('to_pocket_id', 'Requerido en transferencias');
      else if (tx.to_pocket_id === tx.pocket_id) issue('to_pocket_id', 'Debe ser otro bolsillo');
    } else if (tx.to_pocket_id !== null) {
      issue('to_pocket_id', 'Solo aplica a transferencias');
    }

    if (isGoal && tx.goal_id === null) issue('goal_id', 'Requerida en movimientos de metas');
    if (!isGoal && tx.goal_id !== null) issue('goal_id', 'Solo aplica a movimientos de metas');
  });
export type Transaction = z.infer<typeof transactionSchema>;

const movementKind = z.enum(['expense', 'income']);

export const recurringFrequency = z.enum(['daily', 'weekly', 'biweekly', 'monthly']);
export const recurringRuleSchema = syncedRowBase
  .extend({
    label: name,
    type: movementKind,
    amount,
    category_id: id,
    pocket_id: id,
    frequency: recurringFrequency,
    anchor_date: calendarDate,
    end_date: calendarDate.nullable(),
    auto_confirm: z.boolean(),
    paused_at: isoDateTime.nullable(),
  })
  .refine((r) => r.end_date === null || r.end_date >= r.anchor_date, {
    path: ['end_date'],
    message: 'Debe ser igual o posterior a la fecha de inicio',
  });
export type RecurringRule = z.infer<typeof recurringRuleSchema>;

export const quickTemplateSchema = syncedRowBase.extend({
  label: name,
  type: movementKind,
  amount,
  category_id: id,
  pocket_id: id,
  sort_order: z.int(),
});
export type QuickTemplate = z.infer<typeof quickTemplateSchema>;

export const budgetSchema = syncedRowBase.extend({
  category_id: id,
  period: z.enum(['weekly', 'monthly']),
  amount,
});
export type Budget = z.infer<typeof budgetSchema>;
