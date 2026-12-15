/**
 * Money helpers. Amounts are always positive integers in Colombian pesos (RNF-06).
 * The sign comes from the transaction type, never from the number.
 */

/** Largest amount the keypad accepts: $ 999.999.999.999 (RF-TX-04). */
export const MAX_AMOUNT = 999_999_999_999;

export function isValidAmount(value: number): boolean {
  return Number.isSafeInteger(value) && value > 0 && value <= MAX_AMOUNT;
}

/** Thousands separator with dots, no decimals: 1284500 → "1.284.500". */
function groupThousands(value: number): string {
  return Math.abs(Math.trunc(value))
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export type Sign = 'none' | 'plus' | 'minus';

/**
 * Formats pesos as "$ 1.284.500" (RNF-14).
 * Uses the real minus sign "−" (U+2212) so it aligns with "+" in tabular figures.
 */
export function formatCOP(value: number, sign: Sign = 'none'): string {
  const prefix = sign === 'plus' ? '+' : sign === 'minus' ? '−' : value < 0 ? '−' : '';
  return `${prefix}$ ${groupThousands(value)}`;
}

/** Short form for charts: "$ 38 mil", "$ 1,2 M". */
export function formatCOPShort(value: number): string {
  const abs = Math.abs(value);
  const prefix = value < 0 ? '−' : '';
  if (abs >= 1_000_000) {
    const millions = Math.round(abs / 100_000) / 10;
    return `${prefix}$ ${millions.toString().replace('.', ',')} M`;
  }
  if (abs >= 1_000) {
    return `${prefix}$ ${Math.round(abs / 1_000)} mil`;
  }
  return `${prefix}$ ${abs}`;
}

/**
 * Parses what the user typed ("12.500", "$ 12.500", "12500") into pesos.
 * Returns null when there is no valid positive amount.
 */
export function parseCOP(input: string): number | null {
  const digits = input.replace(/[^\d]/g, '');
  if (digits.length === 0) return null;
  const value = Number(digits);
  return isValidAmount(value) ? value : null;
}

/** Rounds up to the next multiple of `step` (used by savings plans and round-ups). */
export function roundUpTo(value: number, step: number): number {
  if (step <= 0 || !Number.isInteger(step)) throw new Error('step must be a positive integer');
  return Math.ceil(value / step) * step;
}

/** Round-up suggestion for RF-SMART-04: difference to the next multiple of `step`. */
export function roundUpDifference(amount: number, step: 500 | 1000 | 5000): number {
  return roundUpTo(amount, step) - amount;
}
