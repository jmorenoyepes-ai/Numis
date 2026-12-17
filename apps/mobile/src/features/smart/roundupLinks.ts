/**
 * Round-up sent for an expense (automatic, or "Sí, mándalo" in the toast), so the
 * "Deshacer" of that expense removes both (HU-53). Lives only while the app is open,
 * like the 5 s undo window it serves.
 */
const links = new Map<string, string>();

export const roundupLinks = {
  link(expenseId: string, roundupId: string): void {
    links.set(expenseId, roundupId);
  },
  /** Returns the linked round-up id and forgets it. */
  take(expenseId: string): string | undefined {
    const id = links.get(expenseId);
    links.delete(expenseId);
    return id;
  },
};
