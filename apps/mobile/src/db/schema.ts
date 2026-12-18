import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

/**
 * Local SQLite schema (docs/05). Same tables and snake_case columns as Postgres,
 * plus the local-only sync columns. No foreign keys on purpose: synced rows may
 * arrive in any order, and validation lives in the Zod schemas of @numis/shared.
 *
 * After changing this file run `pnpm --filter @numis/mobile db:generate`.
 */

export const SYNC_STATUS = ['pending', 'synced', 'error'] as const;
export type SyncStatus = (typeof SYNC_STATUS)[number];

/** Columns every synced table has (docs/05 › Reglas comunes). */
const synced = () => ({
  id: text('id').primaryKey(),
  user_id: text('user_id').notNull(),
  created_at: text('created_at').notNull(),
  updated_at: text('updated_at').notNull(),
  deleted_at: text('deleted_at'),
  server_version: integer('server_version'),
  sync_status: text('sync_status', { enum: SYNC_STATUS }).notNull().default('pending'),
  local_version: integer('local_version').notNull().default(0),
});

const bool = (name: string) => integer(name, { mode: 'boolean' });

export const profiles = sqliteTable('profiles', {
  id: text('id').primaryKey(),
  username: text('username').notNull(),
  display_name: text('display_name').notNull(),
  avatar_color: text('avatar_color').notNull(),
  prefs: text('prefs', { mode: 'json' }).$type<Record<string, unknown>>().notNull().default({}),
  created_at: text('created_at').notNull(),
  updated_at: text('updated_at').notNull(),
  server_version: integer('server_version'),
  sync_status: text('sync_status', { enum: SYNC_STATUS }).notNull().default('pending'),
  local_version: integer('local_version').notNull().default(0),
});

export const pockets = sqliteTable(
  'pockets',
  {
    ...synced(),
    name: text('name').notNull(),
    kind: text('kind', { enum: ['cash', 'bank', 'digital_wallet', 'other'] }).notNull(),
    icon: text('icon').notNull(),
    color: text('color').notNull(),
    initial_balance: integer('initial_balance').notNull().default(0),
    include_in_total: bool('include_in_total').notNull().default(true),
    sort_order: integer('sort_order').notNull().default(0),
    archived_at: text('archived_at'),
    // Simulated bank connection (HU-92): set by the API and pulled; never the full number.
    bank_name: text('bank_name'),
    account_mask: text('account_mask'),
    linked_at: text('linked_at'),
  },
  (t) => [index('pockets_user_idx').on(t.user_id, t.sort_order)],
);

export const categories = sqliteTable(
  'categories',
  {
    ...synced(),
    name: text('name').notNull(),
    kind: text('kind', { enum: ['income', 'expense'] }).notNull(),
    icon: text('icon').notNull(),
    color: text('color').notNull(),
    sort_order: integer('sort_order').notNull().default(0),
    archived_at: text('archived_at'),
  },
  (t) => [index('categories_user_idx').on(t.user_id, t.kind, t.sort_order)],
);

export const goals = sqliteTable('goals', {
  ...synced(),
  name: text('name').notNull(),
  purpose: text('purpose'),
  target_amount: integer('target_amount').notNull(),
  deadline: text('deadline'),
  icon: text('icon').notNull(),
  color: text('color').notNull(),
  archived_at: text('archived_at'),
});

export const recurringRules = sqliteTable('recurring_rules', {
  ...synced(),
  label: text('label').notNull(),
  type: text('type', { enum: ['expense', 'income'] }).notNull(),
  amount: integer('amount').notNull(),
  category_id: text('category_id').notNull(),
  pocket_id: text('pocket_id').notNull(),
  frequency: text('frequency', { enum: ['daily', 'weekly', 'biweekly', 'monthly'] }).notNull(),
  anchor_date: text('anchor_date').notNull(),
  end_date: text('end_date'),
  auto_confirm: bool('auto_confirm').notNull().default(true),
  paused_at: text('paused_at'),
});

export const quickTemplates = sqliteTable('quick_templates', {
  ...synced(),
  label: text('label').notNull(),
  type: text('type', { enum: ['expense', 'income'] }).notNull(),
  amount: integer('amount').notNull(),
  category_id: text('category_id').notNull(),
  pocket_id: text('pocket_id').notNull(),
  sort_order: integer('sort_order').notNull().default(0),
});

export const budgets = sqliteTable('budgets', {
  ...synced(),
  category_id: text('category_id').notNull(),
  period: text('period', { enum: ['weekly', 'monthly'] }).notNull(),
  amount: integer('amount').notNull(),
});

export const transactions = sqliteTable(
  'transactions',
  {
    ...synced(),
    type: text('type', {
      enum: ['expense', 'income', 'transfer', 'goal_deposit', 'goal_withdrawal'],
    }).notNull(),
    amount: integer('amount').notNull(),
    pocket_id: text('pocket_id').notNull(),
    to_pocket_id: text('to_pocket_id'),
    category_id: text('category_id'),
    goal_id: text('goal_id'),
    note: text('note'),
    occurred_at: text('occurred_at').notNull(),
    source: text('source', {
      enum: ['manual', 'quick_template', 'shortcut', 'pocket_mode', 'widget', 'voice', 'roundup', 'recurring'],
    })
      .notNull()
      .default('manual'),
    recurring_rule_id: text('recurring_rule_id'),
  },
  (t) => [
    index('transactions_user_date_idx').on(t.user_id, t.occurred_at),
    index('transactions_pending_idx').on(t.sync_status),
    index('transactions_category_idx').on(t.user_id, t.category_id),
  ],
);

// ── Local-only tables (docs/05 › Tablas solo locales) ─────────────────────

export const syncState = sqliteTable('sync_state', {
  id: integer('id').primaryKey(),
  last_pull_cursor: integer('last_pull_cursor').notNull().default(0),
  last_sync_at: text('last_sync_at'),
  last_error: text('last_error'),
});

/** Why the server rejected a row (sync_status = 'error'), for Ajustes › Sincronización (HU-22). */
export const syncErrors = sqliteTable('sync_errors', {
  row_id: text('row_id').primaryKey(),
  table_name: text('table_name').notNull(),
  reason: text('reason').notNull(),
  at: text('at').notNull(),
});

export const deviceSettings = sqliteTable('device_settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
});

export const pendingConfirmations = sqliteTable('pending_confirmations', {
  id: text('id').primaryKey(),
  recurring_rule_id: text('recurring_rule_id').notNull(),
  scheduled_for: text('scheduled_for').notNull(),
  created_at: text('created_at').notNull(),
});

/** Synced tables in push/pull order (docs/06 › Orden de las tablas). */
export const syncedTables = {
  profiles,
  pockets,
  categories,
  goals,
  recurring_rules: recurringRules,
  quick_templates: quickTemplates,
  budgets,
  transactions,
} as const;
