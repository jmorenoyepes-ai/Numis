import { z } from 'zod';

/*
 * Sign in on the web with the phone's QR, like WhatsApp Web (HU-93, RF-QR-01..04).
 * The web shows a QR (and a 6-digit code), the signed-in phone scans it and confirms,
 * and only then does the browser get a session. The QR is single use and lasts 3 minutes.
 */

export const QR_TTL_MS = 3 * 60 * 1000;

/** Secret carried by the QR: 24 random bytes in base64url. */
export const qrTokenSchema = z.string().regex(/^[A-Za-z0-9_-]{32}$/);
export const qrCodeSchema = z.string().regex(/^\d{6}$/);

/** The phone sends either the scanned token or the code typed by hand. */
export const qrLinkClaimSchema = z.union([
  z.object({ token: qrTokenSchema }),
  z.object({ code: qrCodeSchema }),
]);
export type QrLinkClaim = z.infer<typeof qrLinkClaimSchema>;

export const qrLinkDecisionSchema = z.object({ linkId: z.uuid(), approve: z.boolean() });

/** POST /web/qr: what the browser needs to draw the QR. */
export const qrLinkStartResponseSchema = z.object({
  linkId: z.uuid(),
  token: qrTokenSchema,
  code: qrCodeSchema,
  expiresAt: z.string(),
});
export type QrLinkStartResponse = z.infer<typeof qrLinkStartResponseSchema>;

/** POST /qr-links/claim: what the phone shows before asking to confirm. */
export const qrLinkClaimResponseSchema = z.object({
  linkId: z.uuid(),
  code: qrCodeSchema,
  browser: z.string(),
  expiresAt: z.string(),
});
export type QrLinkClaimResponse = z.infer<typeof qrLinkClaimResponseSchema>;

export const QR_LINK_STATUSES = ['pending', 'scanned', 'approved', 'rejected', 'expired'] as const;
export type QrLinkStatus = (typeof QR_LINK_STATUSES)[number];
export const qrLinkStatusResponseSchema = z.object({ status: z.enum(QR_LINK_STATUSES) });

export const qrLinkDecisionResponseSchema = z.object({ status: z.enum(['approved', 'rejected']) });

/** What goes inside the QR. Scanned with the phone's own camera, it opens the app. */
export function qrPayload(token: string): string {
  return `numis://vincular?t=${token}`;
}

/**
 * The token inside a scanned QR, or null if it is not a Numis QR. Accepts the app link
 * (`numis://vincular?t=…`), the web link (`https://…/vincular?t=…`) and the bare token.
 */
export function parseQrPayload(text: string): string | null {
  const raw = text.trim();
  if (qrTokenSchema.safeParse(raw).success) return raw;
  const match =
    /^(?:numis:\/\/|https:\/\/[^/\s]+\/)vincular\/?\?(?:[^#\s]*&)?t=([A-Za-z0-9_-]{32})(?:[&#]|$)/.exec(
      raw,
    );
  return match?.[1] ?? null;
}

/** "482917" → "482 917", easier to compare on two screens. */
export function formatQrCode(code: string): string {
  return code.length === 6 ? `${code.slice(0, 3)} ${code.slice(3)}` : code;
}

/** Short, human label of the browser asking to sign in: "Chrome en Windows". */
export function browserLabel(userAgent: string | null | undefined): string {
  const ua = userAgent ?? '';
  const browser = /Edg\//.test(ua)
    ? 'Edge'
    : /OPR\/|Opera/.test(ua)
      ? 'Opera'
      : /SamsungBrowser/.test(ua)
        ? 'Samsung Internet'
        : /Firefox\//.test(ua)
          ? 'Firefox'
          : /Chrome\/|CriOS\//.test(ua)
            ? 'Chrome'
            : /Safari\//.test(ua)
              ? 'Safari'
              : 'Un navegador';
  const os = /Windows/.test(ua)
    ? 'Windows'
    : /iPhone|iPad/.test(ua)
      ? 'iPhone'
      : /Mac OS X|Macintosh/.test(ua)
        ? 'Mac'
        : /Android/.test(ua)
          ? 'Android'
          : /CrOS/.test(ua)
            ? 'Chromebook'
            : /Linux/.test(ua)
              ? 'Linux'
              : null;
  return os ? `${browser} en ${os}` : browser;
}
