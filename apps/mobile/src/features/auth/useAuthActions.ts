import {
  loginRequestSchema,
  recoverRequestSchema,
  signupRequestSchema,
  usernameSchema,
  type LoginRequest,
  type SignupRequest,
} from '@numis/shared';

import { es } from '@/i18n/es';

export type AuthResult =
  | { ok: true }
  | { ok: false; message: string };

const TAKEN_USERNAMES_DEMO = new Set(['admin', 'numis', 'soporte']);

/**
 * Contract for Auth screens (HU-01, HU-02, HU-03).
 * Uses @numis/shared Zod schemas for client-side validation and simulates
 * API responses until L wires up src/lib/auth.ts to apps/server.
 */
export function useAuthActions() {
  const checkUsernameAvailable = async (rawUsername: string): Promise<{
    valid: boolean;
    available: boolean;
    error?: string;
  }> => {
    const parsed = usernameSchema.safeParse(rawUsername);
    if (!parsed.success) {
      return {
        valid: false,
        available: false,
        error: parsed.error.issues[0]?.message,
      };
    }
    await new Promise((r) => setTimeout(r, 150));
    const available = !TAKEN_USERNAMES_DEMO.has(parsed.data);
    return { valid: true, available };
  };

  const signup = async (input: SignupRequest): Promise<AuthResult> => {
    const parsed = signupRequestSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        message: parsed.error.issues[0]?.message ?? 'Revisa los datos ingresados',
      };
    }
    await new Promise((r) => setTimeout(r, 300));
    if (TAKEN_USERNAMES_DEMO.has(parsed.data.username)) {
      return { ok: false, message: es.auth.signup.usernameTaken };
    }
    return { ok: true };
  };

  const login = async (input: LoginRequest): Promise<AuthResult> => {
    const parsed = loginRequestSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, message: es.auth.login.invalidError };
    }
    await new Promise((r) => setTimeout(r, 300));
    return { ok: true };
  };

  const recover = async (email: string): Promise<AuthResult> => {
    const parsed = recoverRequestSchema.safeParse({ email });
    if (!parsed.success) {
      return { ok: false, message: 'Escribe un correo válido' };
    }
    await new Promise((r) => setTimeout(r, 250));
    return { ok: true };
  };

  return {
    checkUsernameAvailable,
    signup,
    login,
    recover,
  };
}
