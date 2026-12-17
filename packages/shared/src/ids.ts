import { v5 as uuidv5, v7 as uuidv7 } from 'uuid';

/**
 * Namespace for deterministic ids. Never change it: existing recurring occurrences
 * depend on it (docs/05 › Recurrentes sin duplicados).
 */
export const NUMIS_NAMESPACE = '6f1c2a7e-3b4d-5e6f-8a9b-0c1d2e3f4a5b';

type CryptoLike = { getRandomValues?: (array: Uint8Array) => Uint8Array };

/**
 * 16 random bytes. Uses `crypto.getRandomValues` where it exists (Node, browsers, the
 * server). Hermes — the phone's JS engine — doesn't have it, and adding a native module
 * would need a new APK, so there it falls back to `Math.random`. Ids aren't secrets: they
 * only need to be unique, and UUID v7 already starts with the time in milliseconds.
 */
export function randomBytes16(): Uint8Array {
  const bytes = new Uint8Array(16);
  const crypto = (globalThis as { crypto?: CryptoLike }).crypto;
  if (typeof crypto?.getRandomValues === 'function') return crypto.getRandomValues(bytes);
  for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  return bytes;
}

/** Time-ordered id generated on the device (ADR-08). */
export function newId(): string {
  return uuidv7({ random: randomBytes16() });
}

/**
 * Id of a recurring occurrence. Two devices generating the same occurrence get the
 * same id, so the server keeps only one row (RF-SMART-05).
 */
export function recurringOccurrenceId(ruleId: string, calendarDate: string): string {
  return uuidv5(`${ruleId}:${calendarDate}`, NUMIS_NAMESPACE);
}
