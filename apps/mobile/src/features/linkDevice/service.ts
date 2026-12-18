import {
  parseQrPayload,
  qrLinkClaimResponseSchema,
  qrLinkDecisionResponseSchema,
  type QrLinkClaimResponse,
} from '@numis/shared';
import { requireOptionalNativeModule } from 'expo';
import { appEnv } from '@/lib/env';
import { ApiError, apiRequest } from '@/lib/api';
import { accessToken } from '@/lib/supabase';

/*
 * Link a device: open your session on the web with this phone, like WhatsApp Web (HU-93).
 * An online exception to "the UI only talks to SQLite" (docs/04 › Excepciones en línea):
 * the phone tells the server which browser may enter. No local data changes.
 */

/** The in-app scanner needs expo-camera in the build (Expo Go has it; an old dev build may not). */
export const hasCameraScanner = () => requireOptionalNativeModule('ExpoCamera') !== null;

async function token(): Promise<string> {
  const t = await accessToken();
  if (!t) throw new ApiError('UNAUTHORIZED', 'Inicia sesión de nuevo en el celular', 401);
  return t;
}

/** What the user gave us: a scanned QR (or its token) or the 6-digit code typed by hand. */
export function readLinkInput(text: string): { token: string } | { code: string } | null {
  const tokenFound = parseQrPayload(text);
  if (tokenFound) return { token: tokenFound };
  const digits = text.replace(/\D/g, '');
  return /^\d{6}$/.test(digits) && /^[\d\s-]+$/.test(text.trim()) ? { code: digits } : null;
}

/** Ties the web QR to this account and returns what to show before confirming. */
export async function claimWebLogin(
  input: { token: string } | { code: string },
): Promise<QrLinkClaimResponse> {
  return apiRequest(appEnv().apiUrl, '/qr-links/claim', {
    method: 'POST',
    token: await token(),
    body: input,
    schema: qrLinkClaimResponseSchema,
  });
}

/** "Sí, iniciar sesión" or "No fui yo". */
export async function decideWebLogin(
  linkId: string,
  approve: boolean,
): Promise<'approved' | 'rejected'> {
  const result = await apiRequest(appEnv().apiUrl, '/qr-links/decide', {
    method: 'POST',
    token: await token(),
    body: { linkId, approve },
    schema: qrLinkDecisionResponseSchema,
  });
  return result.status;
}
