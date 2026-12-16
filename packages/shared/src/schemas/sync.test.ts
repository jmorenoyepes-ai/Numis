import { describe, expect, it } from 'vitest';
import { newId } from '../ids';
import { syncRowSchemas } from './sync';

const now = '2026-12-15T17:30:00.000Z';
const base = { id: newId(), user_id: newId(), created_at: now, updated_at: now, deleted_at: null };

describe('syncRowSchemas (docs/06 › Regla del push, paso 1)', () => {
  it('accepts a valid recurring rule and rejects an end before the start', () => {
    const rule = { ...base, label: 'Arriendo', type: 'expense', amount: 900_000, category_id: newId(), pocket_id: newId(), frequency: 'monthly', anchor_date: '2026-12-01', end_date: null, auto_confirm: true, paused_at: null };
    expect(syncRowSchemas.recurring_rules.safeParse(rule).success).toBe(true);
    expect(syncRowSchemas.recurring_rules.safeParse({ ...rule, end_date: '2026-11-30' }).success).toBe(false);
  });

  it('validates quick templates and budgets with positive amounts only', () => {
    const template = { ...base, label: 'Pasaje', type: 'expense', amount: 3_200, category_id: newId(), pocket_id: newId(), sort_order: 0 };
    expect(syncRowSchemas.quick_templates.safeParse(template).success).toBe(true);
    expect(syncRowSchemas.budgets.safeParse({ ...base, category_id: newId(), period: 'monthly', amount: 0 }).success).toBe(false);
  });

  it('drops phone-only columns and, for profiles, everything but the editable fields', () => {
    const pocket = { ...base, name: 'Efectivo', kind: 'cash', icon: 'Money', color: '#8A5A14', initial_balance: 0, include_in_total: true, sort_order: 0, archived_at: null, sync_status: 'pending', local_version: 2 };
    expect(syncRowSchemas.pockets.parse(pocket)).not.toHaveProperty('sync_status');
    const profile = syncRowSchemas.profiles.parse({ id: base.id, username: 'otra', display_name: 'Caro', avatar_color: '#B5562F', prefs: {}, updated_at: now });
    expect(profile).not.toHaveProperty('username');
  });
});
