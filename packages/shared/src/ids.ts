import { v5 as uuidv5, v7 as uuidv7 } from 'uuid';

/**
 * Namespace for deterministic ids. Never change it: existing recurring occurrences
 * depend on it (docs/05 › Recurrentes sin duplicados).
 */
export const NUMIS_NAMESPACE = '6f1c2a7e-3b4d-5e6f-8a9b-0c1d2e3f4a5b';

/** Time-ordered id generated on the device (ADR-08). */
export function newId(): string {
  return uuidv7();
}

/**
 * Id of a recurring occurrence. Two devices generating the same occurrence get the
 * same id, so the server keeps only one row (RF-SMART-05).
 */
export function recurringOccurrenceId(ruleId: string, calendarDate: string): string {
  return uuidv5(`${ruleId}:${calendarDate}`, NUMIS_NAMESPACE);
}
