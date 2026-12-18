import { prefilledEntryHref } from '@/features/pocketMode/service';
import { saveQuickAdd, voiceDraft, type VoiceDraft } from '@/features/transactions/service';
import type { RepoContext } from '@/repos';

/*
 * "Registro por voz" without opening the app (HU-80, RF-FAST-06; docs/15 › B3): from the
 * widget's microphone, the icon's quick action or a `numis://bolsillo/voz?texto=…` link
 * (a Siri Shortcut on iPhone). When the phrase says the amount and what it was for, it is
 * saved right away and the person gets "Listo" with "Deshacer"; if something is missing,
 * the screen asks only for that.
 */

export type VoiceSource = 'widget' | 'shortcut';

export type VoiceOutcome =
  | { kind: 'saved'; transactionId: string; message: string; draft: VoiceDraft }
  | { kind: 'needs-input'; missing: 'amount' | 'category' | 'pocket'; draft: VoiceDraft };

/** What a source is stored as (docs/05 › transactions.source). */
const SOURCE = { widget: 'widget', shortcut: 'shortcut' } as const;

export function registerByVoice(ctx: RepoContext, text: string, from: VoiceSource): VoiceOutcome {
  const draft = voiceDraft(ctx, text);
  if (draft.amount === null) return { kind: 'needs-input', missing: 'amount', draft };
  if (!draft.categoryHeard || draft.categoryId === null) return { kind: 'needs-input', missing: 'category', draft };
  if (draft.pocketId === null) return { kind: 'needs-input', missing: 'pocket', draft };
  const { transaction, message } = saveQuickAdd(ctx, {
    type: draft.type,
    amount: draft.amount,
    categoryId: draft.categoryId,
    pocketId: draft.pocketId,
    note: draft.note,
    source: SOURCE[from],
  });
  return { kind: 'saved', transactionId: transaction.id, message, draft };
}

/** Reads `from` and `texto` of the voice route. */
export function parseVoiceParams(params: { from?: string | string[]; texto?: string | string[] }): {
  from: VoiceSource;
  text: string | null;
} {
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const text = one(params.texto)?.trim();
  return { from: one(params.from) === 'widget' ? 'widget' : 'shortcut', text: text ? text.slice(0, 200) : null };
}

/**
 * "Completar a mano": opens pocket-mode registration with what was already understood (amount,
 * category, note), so nothing heard has to be typed again (pedido en la prueba del 17 dic).
 */
export function handEntryHref(draft: VoiceDraft): string {
  return prefilledEntryHref(draft.type, { amount: draft.amount, categoryId: draft.categoryId, note: draft.note });
}
