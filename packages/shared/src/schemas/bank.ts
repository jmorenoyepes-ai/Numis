import { z } from 'zod';

/*
 * Simulated bank connection (HU-92, RF-BANK-01..03). Numis never asks for the bank password
 * and only keeps the last 4 digits of the account. Nothing is read from the bank.
 */

export const BANKS = [
  'Bancolombia',
  'Davivienda',
  'Banco de Bogotá',
  'BBVA',
  'Banco de Occidente',
  'Banco Popular',
  'Banco Caja Social',
  'Banco AV Villas',
  'Scotiabank Colpatria',
  'Itaú',
  'Banco Falabella',
  'Nu',
  'Lulo Bank',
  'Otro banco',
] as const;
export type Bank = (typeof BANKS)[number];

export const ACCOUNT_TYPES = { savings: 'Ahorros', checking: 'Corriente' } as const;

const id = z.uuid();

/** What the phone sends to start: only the last 4 digits travel, never the full number. */
export const bankLinkStartSchema = z.object({
  pocketId: id,
  bank: z.enum(BANKS),
  accountType: z.enum(['savings', 'checking']),
  last4: z.string().regex(/^\d{4}$/, 'Los últimos 4 dígitos'),
  holder: z.string().trim().min(3, 'Escribe el nombre del titular').max(60),
});
export type BankLinkStart = z.infer<typeof bankLinkStartSchema>;

export const bankLinkVerifySchema = z.object({
  linkId: id,
  code: z.string().regex(/^\d{6}$/, 'El código tiene 6 números'),
});

export const bankLinkStartResponseSchema = z.object({
  linkId: id,
  expiresAt: z.string(),
  /** "ca•••@gmail.com", so the user knows where to look. */
  emailHint: z.string(),
});
export type BankLinkStartResponse = z.infer<typeof bankLinkStartResponseSchema>;

export const bankLinkVerifyResponseSchema = z.object({
  pocketId: id,
  bank_name: z.string(),
  account_mask: z.string(),
  linked_at: z.string(),
});
export type BankLinkVerifyResponse = z.infer<typeof bankLinkVerifyResponseSchema>;

/** "12345678901" → "•••• 8901". */
export function maskAccount(last4: string): string {
  return `•••• ${last4}`;
}

/** The account number of the form: 6 to 20 digits, spaces and dashes allowed. Null if invalid. */
export function accountLast4(accountNumber: string): string | null {
  const digits = accountNumber.replace(/[\s-]/g, '');
  return /^\d{6,20}$/.test(digits) ? digits.slice(-4) : null;
}

/** "carolina@gmail.com" → "ca•••@gmail.com". */
export function emailHint(email: string): string {
  const [user = '', domain = ''] = email.split('@');
  return `${user.slice(0, 2)}•••@${domain}`;
}
