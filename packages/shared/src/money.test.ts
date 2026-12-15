import { describe, expect, it } from 'vitest';
import {
  MAX_AMOUNT,
  formatCOP,
  formatCOPShort,
  isValidAmount,
  parseCOP,
  roundUpDifference,
  roundUpTo,
} from './money';

describe('formatCOP', () => {
  it('groups thousands with dots and a space after $', () => {
    expect(formatCOP(1_284_500)).toBe('$ 1.284.500');
    expect(formatCOP(0)).toBe('$ 0');
    expect(formatCOP(999)).toBe('$ 999');
    expect(formatCOP(MAX_AMOUNT)).toBe('$ 999.999.999.999');
  });

  it('adds explicit signs', () => {
    expect(formatCOP(3_200, 'minus')).toBe('−$ 3.200');
    expect(formatCOP(1_500_000, 'plus')).toBe('+$ 1.500.000');
    expect(formatCOP(-5_000)).toBe('−$ 5.000');
  });
});

describe('formatCOPShort', () => {
  it('abbreviates thousands and millions', () => {
    expect(formatCOPShort(38_000)).toBe('$ 38 mil');
    expect(formatCOPShort(1_200_000)).toBe('$ 1,2 M');
    expect(formatCOPShort(2_000_000)).toBe('$ 2 M');
    expect(formatCOPShort(850)).toBe('$ 850');
    expect(formatCOPShort(-38_000)).toBe('−$ 38 mil');
  });
});

describe('parseCOP', () => {
  it('reads what the user typed', () => {
    expect(parseCOP('12.500')).toBe(12_500);
    expect(parseCOP('$ 12.500')).toBe(12_500);
    expect(parseCOP('3200')).toBe(3_200);
  });

  it('rejects empty, zero and too large values', () => {
    expect(parseCOP('')).toBeNull();
    expect(parseCOP('$')).toBeNull();
    expect(parseCOP('0')).toBeNull();
    expect(parseCOP('1000000000000')).toBeNull();
  });
});

describe('isValidAmount', () => {
  it('accepts only positive integers within the limit', () => {
    expect(isValidAmount(1)).toBe(true);
    expect(isValidAmount(MAX_AMOUNT)).toBe(true);
    expect(isValidAmount(0)).toBe(false);
    expect(isValidAmount(-1)).toBe(false);
    expect(isValidAmount(10.5)).toBe(false);
    expect(isValidAmount(MAX_AMOUNT + 1)).toBe(false);
  });
});

describe('roundUpTo / roundUpDifference', () => {
  it('rounds up to the next multiple', () => {
    expect(roundUpTo(66_667, 100)).toBe(66_700);
    expect(roundUpTo(70_000, 100)).toBe(70_000);
  });

  it('rejects invalid steps', () => {
    expect(() => roundUpTo(10, 0)).toThrow();
    expect(() => roundUpTo(10, 2.5)).toThrow();
  });

  it('suggests the round-up difference (RF-SMART-04)', () => {
    expect(roundUpDifference(3_200, 1000)).toBe(800);
    expect(roundUpDifference(3_200, 500)).toBe(300);
    expect(roundUpDifference(3_200, 5000)).toBe(1_800);
    expect(roundUpDifference(3_000, 1000)).toBe(0);
  });
});
