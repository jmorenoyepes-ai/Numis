const TECHNICAL_PATTERNS = [
  /algo salió mal/i,
  /internal/i,
  /network/i,
  /timeout/i,
  /fetch/i,
  /econn/i,
  /unexpected/i,
  /sqlite/i,
];

/**
 * Turns technical or generic errors into reassuring, human-friendly messages.
 * Preserves actionable user guidance (e.g., password rules, duplicate names).
 */
export function friendlyErrorMessage(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  if (TECHNICAL_PATTERNS.some((rx) => rx.test(raw))) {
    return 'Tenemos problemas en este momento, lo solucionaremos pronto.';
  }
  return raw;
}
