import {
  accountLast4,
  bankLinkStartResponseSchema,
  bankLinkVerifyResponseSchema,
  type Bank,
  type BankLinkStartResponse,
  type BankLinkVerifyResponse,
} from '@numis/shared';
import { appEnv } from '@/lib/env';
import { ApiError, apiRequest } from '@/lib/api';
import { accessToken } from '@/lib/supabase';
import { useSync } from '@/sync/useSync';

/*
 * Simulated bank connection (HU-92). Like the profile photo, it is an online exception to
 * "the UI only talks to SQLite" (docs/04 › Excepciones en línea): it needs the server to
 * email the code. The pocket itself is always created offline first; the connection arrives
 * back through the normal pull.
 */

export interface BankForm {
  pocketId: string;
  bank: Bank;
  accountType: 'savings' | 'checking';
  accountNumber: string;
  holder: string;
}

export type FormErrors = Partial<Record<'bank' | 'accountNumber' | 'holder', string>>;

/** Checks the form on the phone. The full number never leaves it: only the last 4 digits. */
export function validateBankForm(form: Omit<BankForm, 'pocketId' | 'bank'> & { bank: Bank | null }): FormErrors {
  const errors: FormErrors = {};
  if (!form.bank) errors.bank = 'Elige tu banco';
  if (!accountLast4(form.accountNumber)) errors.accountNumber = 'Escribe el número de cuenta (de 6 a 20 dígitos)';
  if (form.holder.trim().length < 3) errors.holder = 'Escribe el nombre del titular';
  return errors;
}

async function token(): Promise<string> {
  const t = await accessToken();
  if (!t) throw new ApiError('UNAUTHORIZED', 'Inicia sesión de nuevo para conectar tu banco', 401);
  return t;
}

/** Syncs first (the server must know the new pocket), then asks for the code. */
export async function requestBankCode(form: BankForm): Promise<BankLinkStartResponse> {
  const last4 = accountLast4(form.accountNumber);
  if (!last4) throw new ApiError('VALIDATION_ERROR', 'Número de cuenta inválido');
  await useSync.getState().syncNow();
  return apiRequest(appEnv().apiUrl, '/bank-links', {
    method: 'POST',
    token: await token(),
    body: { pocketId: form.pocketId, bank: form.bank, accountType: form.accountType, last4, holder: form.holder.trim() },
    schema: bankLinkStartResponseSchema,
  });
}

/** Checks the code; on success syncs so the pocket shows "Conectado". */
export async function confirmBankCode(linkId: string, code: string): Promise<BankLinkVerifyResponse> {
  const result = await apiRequest(appEnv().apiUrl, '/bank-links/verify', {
    method: 'POST',
    token: await token(),
    body: { linkId, code },
    schema: bankLinkVerifyResponseSchema,
  });
  await useSync.getState().syncNow();
  return result;
}

/** "Conectado · Bancolombia •••• 1234", or null when the pocket is not connected. */
export function connectionLabel(pocket: { bank_name: string | null; account_mask: string | null; linked_at: string | null }): string | null {
  return pocket.linked_at && pocket.bank_name ? `Conectado · ${pocket.bank_name}${pocket.account_mask ? ` ${pocket.account_mask}` : ''}` : null;
}
