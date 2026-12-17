import { usernameSchema, type ChangePasswordRequest, type LoginRequest, type SignupRequest } from '@numis/shared';
import { useMemo } from 'react';
import { ZodError } from 'zod';

import { ApiError } from '@/lib/api';
import { accountApi, useSession } from './useSession';

export type AuthResult = { ok: true } | { ok: false; message: string };

/** Turns any error of the account flows into a message the screen can show as is. */
function toMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message; // the API already answers in friendly Spanish
  if (error instanceof ZodError) return error.issues[0]?.message ?? 'Revisa los datos ingresados';
  console.error('[auth]', error);
  return 'Algo salió mal. Intenta de nuevo.';
}

async function attempt(action: () => Promise<unknown>): Promise<AuthResult> {
  try {
    await action();
    return { ok: true };
  } catch (error) {
    return { ok: false, message: toMessage(error) };
  }
}

/**
 * Contract for the Auth screens (HU-01, HU-02, HU-03), backed by the real API and
 * `useSession` (the session is kept in SecureStore). On success `useSession().status`
 * becomes 'signed-in'. The functions are stable, so they are safe in effect deps.
 */
export function useAuthActions() {
  const signUp = useSession((s) => s.signUp);
  const signIn = useSession((s) => s.signIn);
  const deleteAccount = useSession((s) => s.deleteAccount);

  return useMemo(
    () => ({
      async checkUsernameAvailable(rawUsername: string): Promise<{ valid: boolean; available: boolean; error?: string }> {
        const parsed = usernameSchema.safeParse(rawUsername);
        if (!parsed.success) return { valid: false, available: false, error: parsed.error.issues[0]?.message };
        try {
          return { valid: true, available: await accountApi.isUsernameAvailable(parsed.data) };
        } catch (error) {
          // Without internet we can't know; don't block the form, the signup checks again.
          return { valid: false, available: false, error: toMessage(error) };
        }
      },
      signup: (input: SignupRequest) => attempt(() => signUp(input)),
      login: (input: LoginRequest) => attempt(() => signIn(input)),
      recover: (email: string) => attempt(() => accountApi.requestPasswordRecovery(email)),
      /** HU-62. Needs internet; a wrong current password answers "Tu contraseña actual no es correcta". */
      changePassword: (input: ChangePasswordRequest) => attempt(() => accountApi.changePassword(input)),
      /** HU-61. Needs internet; on success the app goes back to the welcome screen. */
      deleteAccount: (confirmUsername: string) => attempt(() => deleteAccount(confirmUsername)),
    }),
    [signUp, signIn, deleteAccount],
  );
}
