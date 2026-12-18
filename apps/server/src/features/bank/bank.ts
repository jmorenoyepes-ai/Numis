import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import {
  ACCOUNT_TYPES,
  bankLinkStartSchema,
  bankLinkVerifySchema,
  emailHint,
  maskAccount,
  newId,
  type BankLinkStartResponse,
  type BankLinkVerifyResponse,
} from '@numis/shared';
import { ApiHttpError } from '@/lib/http';
import type { Mailer } from '@/lib/mailer';
import { createRateLimiter } from '@/lib/rate-limit';
import { layout } from '@/features/notify/templates';

/*
 * Simulated bank connection (HU-92, RF-BANK-01..03). Nothing talks to a bank: the user fills a
 * form, we email a 6-digit code and, when it matches, the pocket shows "Conectado". The code is
 * stored only as an HMAC, expires in 10 minutes and allows 5 attempts.
 */

export const CODE_TTL_MS = 10 * 60 * 1000;
export const MAX_ATTEMPTS = 5;

export interface BankLinkRow {
  id: string;
  user_id: string;
  pocket_id: string;
  bank_name: string;
  account_mask: string;
  code_hash: string;
  attempts: number;
  expires_at: string;
  verified_at: string | null;
}

export interface BankBackend {
  /** The user's pocket if it exists on the server and is not deleted. */
  findPocket(userId: string, pocketId: string): Promise<{ id: string; kind: string } | null>;
  emailOf(userId: string): Promise<string | null>;
  insertLink(row: BankLinkRow): Promise<void>;
  findLink(userId: string, linkId: string): Promise<BankLinkRow | null>;
  updateLink(linkId: string, patch: Partial<Pick<BankLinkRow, 'attempts' | 'verified_at'>>): Promise<void>;
  /** Writes the connection on the pocket (bumps server_version, so phones pull it). */
  markPocketLinked(userId: string, pocketId: string, patch: { bank_name: string; account_mask: string; linked_at: string }): Promise<void>;
}

export interface BankDeps {
  backend: BankBackend;
  mailer: Mailer;
  /** Key for the code HMAC (the server secret). */
  secret: string;
  now?: () => Date;
  /** In development without SMTP the code is printed in the server console. */
  devLog?: (message: string) => void;
}

export const hashCode = (secret: string, linkId: string, code: string) =>
  createHmac('sha256', secret).update(`${linkId}:${code}`).digest('hex');

/** 5 codes per user every 10 minutes, so nobody floods an inbox. */
const startLimit = createRateLimiter(5);

/** POST /bank-links: validates the form, creates the code and emails it. */
export async function startBankLink(userId: string, body: unknown, deps: BankDeps): Promise<BankLinkStartResponse> {
  const input = bankLinkStartSchema.parse(body);
  startLimit(userId);
  const pocket = await deps.backend.findPocket(userId, input.pocketId);
  if (!pocket) throw new ApiHttpError(404, 'NOT_FOUND', 'Ese bolsillo aún no está en el servidor. Sincroniza e inténtalo de nuevo.');
  if (pocket.kind !== 'bank') throw new ApiHttpError(400, 'VALIDATION_ERROR', 'Solo los bolsillos de tipo banco se pueden conectar.');
  const email = await deps.backend.emailOf(userId);
  if (!email) throw new ApiHttpError(400, 'VALIDATION_ERROR', 'Tu cuenta no tiene correo.');

  const now = (deps.now ?? (() => new Date()))();
  const linkId = newId();
  const code = randomInt(0, 1_000_000).toString().padStart(6, '0');
  const mask = maskAccount(input.last4);
  const expiresAt = new Date(now.getTime() + CODE_TTL_MS).toISOString();

  if (!deps.mailer.configured) {
    if (!deps.devLog) throw new ApiHttpError(503, 'EMAIL_UNAVAILABLE', 'El envío de correos no está configurado. Inténtalo más tarde.');
    deps.devLog(`[correo] código de ${input.bank} ${mask}: ${code}`);
  }
  await deps.backend.insertLink({
    id: linkId,
    user_id: userId,
    pocket_id: pocket.id,
    bank_name: input.bank,
    account_mask: mask,
    code_hash: hashCode(deps.secret, linkId, code),
    attempts: 0,
    expires_at: expiresAt,
    verified_at: null,
  });
  if (deps.mailer.configured) {
    await deps.mailer.send(
      layout({
        to: email,
        subject: `Tu código de Numis: ${code}`,
        title: 'Confirma la conexión con tu banco',
        highlight: code,
        lines: [
          `Pediste conectar tu cuenta ${ACCOUNT_TYPES[input.accountType].toLowerCase()} de ${input.bank} ${mask} a Numis.`,
          'Escribe este código en la app. Vence en 10 minutos.',
          'Numis nunca te pide la clave de tu banco. Si no fuiste tú, ignora este correo.',
          'Conexión simulada: Numis no lee datos de tu banco.',
        ],
        footer: 'Este correo es parte de la verificación de tu cuenta en Numis.',
      }),
    );
  }
  return { linkId, expiresAt, emailHint: emailHint(email) };
}

/** POST /bank-links/verify: checks the code and marks the pocket as connected. */
export async function verifyBankLink(userId: string, body: unknown, deps: BankDeps): Promise<BankLinkVerifyResponse> {
  const { linkId, code } = bankLinkVerifySchema.parse(body);
  const link = await deps.backend.findLink(userId, linkId);
  if (!link || link.verified_at !== null) throw new ApiHttpError(404, 'NOT_FOUND', 'Pide un código nuevo.');
  const now = (deps.now ?? (() => new Date()))();
  if (link.attempts >= MAX_ATTEMPTS) throw new ApiHttpError(429, 'RATE_LIMITED', 'Demasiados intentos. Pide un código nuevo.');
  if (new Date(link.expires_at).getTime() <= now.getTime()) throw new ApiHttpError(410, 'CODE_EXPIRED', 'El código venció. Pide uno nuevo.');

  const expected = Buffer.from(link.code_hash, 'hex');
  const given = Buffer.from(hashCode(deps.secret, linkId, code), 'hex');
  if (!timingSafeEqual(expected, given)) {
    const attempts = link.attempts + 1;
    await deps.backend.updateLink(linkId, { attempts });
    const left = MAX_ATTEMPTS - attempts;
    throw new ApiHttpError(
      400,
      'CODE_INVALID',
      left > 0 ? `Código incorrecto. Te ${left === 1 ? 'queda 1 intento' : `quedan ${left} intentos`}.` : 'Código incorrecto. Pide un código nuevo.',
      { attemptsLeft: left },
    );
  }
  const linkedAt = now.toISOString();
  await deps.backend.updateLink(linkId, { verified_at: linkedAt });
  const patch = { bank_name: link.bank_name, account_mask: link.account_mask, linked_at: linkedAt };
  await deps.backend.markPocketLinked(userId, link.pocket_id, patch);
  return { pocketId: link.pocket_id, ...patch };
}
