/** Current time as ISO 8601 UTC, the format of every *_at column (docs/05). */
export const nowIsoUtc = (now: Date = new Date()): string => now.toISOString();
