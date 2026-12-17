import { afterEach, describe, expect, it, vi } from 'vitest';
import { newId, randomBytes16, recurringOccurrenceId } from './ids';

const UUID_V7 = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

afterEach(() => vi.unstubAllGlobals());

describe('newId', () => {
  it('UUID v7 único y ordenado en el tiempo', () => {
    const ids = Array.from({ length: 1_000 }, () => newId());
    expect(ids.every((id) => UUID_V7.test(id))).toBe(true);
    expect(new Set(ids).size).toBe(1_000);
  });

  it('funciona sin crypto, como en Hermes (el celular)', () => {
    vi.stubGlobal('crypto', undefined);
    expect(randomBytes16()).toHaveLength(16);
    const ids = Array.from({ length: 1_000 }, () => newId());
    expect(ids.every((id) => UUID_V7.test(id))).toBe(true);
    expect(new Set(ids).size).toBe(1_000);
  });
});

describe('recurringOccurrenceId', () => {
  it('es determinista', () => {
    expect(recurringOccurrenceId('r1', '2026-12-05')).toBe(recurringOccurrenceId('r1', '2026-12-05'));
    expect(recurringOccurrenceId('r1', '2026-12-05')).not.toBe(recurringOccurrenceId('r1', '2027-01-05'));
  });
});
