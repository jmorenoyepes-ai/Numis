import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import {
  browserLabel,
  newId,
  QR_TTL_MS,
  qrLinkClaimSchema,
  qrLinkDecisionSchema,
  type QrLinkClaimResponse,
  type QrLinkStartResponse,
  type QrLinkStatus,
  type Session,
} from '@numis/shared';
import { ApiHttpError } from '@/lib/http';
import { createRateLimiter } from '@/lib/rate-limit';

/*
 * Sign in on the web with the phone, like WhatsApp Web (HU-93, RF-QR-01..04).
 *
 * 1. The browser asks for a QR: it gets a token (drawn in the QR), a 6-digit code (to type by
 *    hand) and, in an httpOnly cookie, a browser secret that never leaves it.
 * 2. The signed-in phone scans the QR (or types the code): the link becomes "scanned" and is
 *    tied to that user. The phone shows which browser asked and the code, to compare.
 * 3. The phone approves or rejects. Nothing happens on the web until the phone approves.
 * 4. The browser, asking every 2 s with its secret, gets the session once and the link is used.
 *
 * Only hashes of the token and the secret are stored. A link lasts 3 minutes and is single use.
 */

export type QrLinkRowStatus = 'pending' | 'scanned' | 'approved' | 'rejected' | 'used';

export interface QrLinkRow {
  id: string;
  token_hash: string;
  browser_hash: string;
  code: string;
  browser_label: string;
  status: QrLinkRowStatus;
  user_id: string | null;
  expires_at: string;
  scanned_at: string | null;
  decided_at: string | null;
}

export interface QrBackend {
  insertLink(row: QrLinkRow): Promise<void>;
  findById(id: string): Promise<QrLinkRow | null>;
  findByTokenHash(tokenHash: string): Promise<QrLinkRow | null>;
  /** A link still waiting to be scanned with this code (codes repeat only after expiring). */
  findPendingByCode(code: string, nowIso: string): Promise<QrLinkRow | null>;
  /** Changes the status only if it is still `from`; false if someone else changed it first. */
  updateIf(id: string, from: QrLinkRowStatus, patch: Partial<QrLinkRow>): Promise<boolean>;
  /** A fresh session for the user, without their password. */
  createSession(userId: string): Promise<Session>;
}

export interface QrDeps {
  backend: QrBackend;
  now?: () => Date;
}

const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');
const nowOf = (deps: QrDeps) => (deps.now ?? (() => new Date()))();
const expired = (row: QrLinkRow, now: Date) => new Date(row.expires_at).getTime() <= now.getTime();

/** 10 scans per user every 10 minutes: guessing codes is pointless. */
const claimLimit = createRateLimiter(10);

/** POST /web/qr: a new QR for this browser. `browserSecret` goes only in an httpOnly cookie. */
export async function startQrLink(
  userAgent: string | null,
  deps: QrDeps,
): Promise<QrLinkStartResponse & { browserSecret: string }> {
  const now = nowOf(deps);
  const token = randomBytes(24).toString('base64url');
  const browserSecret = randomBytes(32).toString('base64url');
  const nowIso = now.toISOString();

  let code = '';
  for (let tries = 0; tries < 5 && !code; tries++) {
    const candidate = randomInt(0, 1_000_000).toString().padStart(6, '0');
    if (!(await deps.backend.findPendingByCode(candidate, nowIso))) code = candidate;
  }
  if (!code) throw new ApiHttpError(503, 'INTERNAL', 'Inténtalo de nuevo en un momento.');

  const row: QrLinkRow = {
    id: newId(),
    token_hash: sha256(token),
    browser_hash: sha256(browserSecret),
    code,
    browser_label: browserLabel(userAgent).slice(0, 60),
    status: 'pending',
    user_id: null,
    expires_at: new Date(now.getTime() + QR_TTL_MS).toISOString(),
    scanned_at: null,
    decided_at: null,
  };
  await deps.backend.insertLink(row);
  return { linkId: row.id, token, code, expiresAt: row.expires_at, browserSecret };
}

/** POST /qr-links/claim: the phone scanned the QR or typed the code. */
export async function claimQrLink(
  userId: string,
  body: unknown,
  deps: QrDeps,
): Promise<QrLinkClaimResponse> {
  const input = qrLinkClaimSchema.parse(body);
  claimLimit(userId);
  const now = nowOf(deps);
  const row =
    'token' in input
      ? await deps.backend.findByTokenHash(sha256(input.token))
      : await deps.backend.findPendingByCode(input.code, now.toISOString());
  if (!row || row.status !== 'pending') {
    throw new ApiHttpError(
      404,
      'NOT_FOUND',
      'Ese código ya no sirve. Recarga la página de Numis en el computador.',
    );
  }
  if (expired(row, now)) {
    throw new ApiHttpError(
      410,
      'CODE_EXPIRED',
      'El código venció. Recarga la página de Numis en el computador.',
    );
  }
  const taken = await deps.backend.updateIf(row.id, 'pending', {
    status: 'scanned',
    user_id: userId,
    scanned_at: now.toISOString(),
  });
  if (!taken) throw new ApiHttpError(404, 'NOT_FOUND', 'Ese código ya se usó.');
  return { linkId: row.id, code: row.code, browser: row.browser_label, expiresAt: row.expires_at };
}

/** POST /qr-links/decide: the phone says "sí, soy yo" or "no fui yo". */
export async function decideQrLink(
  userId: string,
  body: unknown,
  deps: QrDeps,
): Promise<{ status: 'approved' | 'rejected' }> {
  const { linkId, approve } = qrLinkDecisionSchema.parse(body);
  const now = nowOf(deps);
  const row = await deps.backend.findById(linkId);
  if (!row || row.user_id !== userId || row.status !== 'scanned') {
    throw new ApiHttpError(404, 'NOT_FOUND', 'Esta solicitud ya no existe.');
  }
  if (approve && expired(row, now)) {
    throw new ApiHttpError(
      410,
      'CODE_EXPIRED',
      'La solicitud venció. Recarga la página y escanea de nuevo.',
    );
  }
  const status = approve ? 'approved' : 'rejected';
  const ok = await deps.backend.updateIf(row.id, 'scanned', {
    status,
    decided_at: now.toISOString(),
  });
  if (!ok) throw new ApiHttpError(404, 'NOT_FOUND', 'Esta solicitud ya no existe.');
  return { status };
}

/**
 * GET /web/qr/:id: the browser asks how its QR is going. Only the browser holding the secret
 * learns anything; once approved, it gets the session exactly once.
 */
export async function pollQrLink(
  linkId: string,
  browserSecret: string | null,
  deps: QrDeps,
): Promise<{ status: QrLinkStatus; session?: Session; userId?: string }> {
  const row = browserSecret ? await deps.backend.findById(linkId) : null;
  const given = Buffer.from(sha256(browserSecret ?? ''), 'hex');
  const stored = Buffer.from(row?.browser_hash ?? '', 'hex');
  if (!row || given.length !== stored.length || !timingSafeEqual(given, stored)) {
    throw new ApiHttpError(404, 'NOT_FOUND', 'Pide un código QR nuevo.');
  }
  const now = nowOf(deps);
  if (row.status === 'approved' && row.user_id) {
    if (!(await deps.backend.updateIf(row.id, 'approved', { status: 'used' })))
      return { status: 'expired' };
    return {
      status: 'approved',
      session: await deps.backend.createSession(row.user_id),
      userId: row.user_id,
    };
  }
  if (row.status === 'rejected') return { status: 'rejected' };
  if (row.status === 'used' || expired(row, now)) return { status: 'expired' };
  return { status: row.status };
}
