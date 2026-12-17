import { describe, expect, it } from 'vitest';
import { newId, recurringOccurrenceId } from '../ids';
import { PRIVACY_POLICY_VERSION } from '../legal/privacyPolicy';
import { pullQuerySchema, pushRequestSchema, signupRequestSchema } from './api';
import { transactionSchema } from './entities';

const now = '2026-12-15T17:30:00.000Z';
const base = () => ({
  id: newId(),
  user_id: newId(),
  created_at: now,
  updated_at: now,
  deleted_at: null,
  amount: 3_200,
  pocket_id: newId(),
  to_pocket_id: null,
  category_id: null,
  goal_id: null,
  note: null,
  occurred_at: now,
  source: 'manual' as const,
  recurring_rule_id: null,
});

describe('transactionSchema', () => {
  it('accepts a valid expense', () => {
    expect(transactionSchema.safeParse({ ...base(), type: 'expense', category_id: newId() }).success).toBe(true);
  });

  it('requires a category on income/expense', () => {
    const r = transactionSchema.safeParse({ ...base(), type: 'expense' });
    expect(r.success).toBe(false);
  });

  it('rejects a category on transfers and requires another pocket', () => {
    const tx = base();
    expect(transactionSchema.safeParse({ ...tx, type: 'transfer', to_pocket_id: newId() }).success).toBe(true);
    expect(transactionSchema.safeParse({ ...tx, type: 'transfer' }).success).toBe(false);
    expect(transactionSchema.safeParse({ ...tx, type: 'transfer', to_pocket_id: tx.pocket_id }).success).toBe(false);
    expect(
      transactionSchema.safeParse({ ...tx, type: 'transfer', to_pocket_id: newId(), category_id: newId() }).success,
    ).toBe(false);
  });

  it('only goal movements carry a goal', () => {
    expect(transactionSchema.safeParse({ ...base(), type: 'goal_deposit', goal_id: newId() }).success).toBe(true);
    expect(transactionSchema.safeParse({ ...base(), type: 'goal_withdrawal' }).success).toBe(false);
    expect(
      transactionSchema.safeParse({ ...base(), type: 'expense', category_id: newId(), goal_id: newId() }).success,
    ).toBe(false);
    expect(
      transactionSchema.safeParse({ ...base(), type: 'expense', category_id: newId(), to_pocket_id: newId() })
        .success,
    ).toBe(false);
  });

  it('rejects zero, negative and decimal amounts (RNF-06)', () => {
    for (const amount of [0, -100, 10.5]) {
      expect(transactionSchema.safeParse({ ...base(), type: 'expense', category_id: newId(), amount }).success).toBe(
        false,
      );
    }
  });
});

describe('signupRequestSchema (RF-AUTH-02, 03)', () => {
  const valid = { email: 'caro@example.com', username: 'Caro.92', password: 'clave1234', displayName: 'Caro', acceptedPolicyVersion: PRIVACY_POLICY_VERSION };

  it('normalizes the username to lowercase', () => {
    const r = signupRequestSchema.parse(valid);
    expect(r.username).toBe('caro.92');
  });

  it('rejects weak passwords and invalid usernames', () => {
    expect(signupRequestSchema.safeParse({ ...valid, password: 'corta1' }).success).toBe(false);
    expect(signupRequestSchema.safeParse({ ...valid, password: 'sololetras' }).success).toBe(false);
    expect(signupRequestSchema.safeParse({ ...valid, password: '12345678' }).success).toBe(false);
    expect(signupRequestSchema.safeParse({ ...valid, username: 'ca' }).success).toBe(false);
    expect(signupRequestSchema.safeParse({ ...valid, username: 'caro-92' }).success).toBe(false);
  });
});

describe('sync envelopes', () => {
  it('limits push batches to 200 changes', () => {
    const change = { table: 'transactions', row: { id: newId() } };
    expect(pushRequestSchema.safeParse({ deviceId: newId(), changes: [change] }).success).toBe(true);
    expect(
      pushRequestSchema.safeParse({ deviceId: newId(), changes: Array.from({ length: 201 }, () => change) }).success,
    ).toBe(false);
    expect(pushRequestSchema.safeParse({ deviceId: newId(), changes: [{ table: 'users', row: { id: newId() } }] }).success).toBe(false);
  });

  it('coerces pull query params with defaults', () => {
    expect(pullQuerySchema.parse({})).toEqual({ cursor: 0, limit: 500 });
    expect(pullQuerySchema.parse({ cursor: '18000', limit: '50' })).toEqual({ cursor: 18_000, limit: 50 });
    expect(pullQuerySchema.safeParse({ limit: '501' }).success).toBe(false);
  });
});

describe('ids', () => {
  it('newId generates distinct v7 uuids', () => {
    const a = newId();
    expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7/);
    expect(newId()).not.toBe(a);
  });

  it('recurring occurrence ids are deterministic (RF-SMART-05)', () => {
    const rule = '0193f0c2-0000-7000-8000-000000000001';
    expect(recurringOccurrenceId(rule, '2026-12-05')).toBe(recurringOccurrenceId(rule, '2026-12-05'));
    expect(recurringOccurrenceId(rule, '2026-12-05')).not.toBe(recurringOccurrenceId(rule, '2027-01-05'));
  });
});
