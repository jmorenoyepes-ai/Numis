import type { ChangePasswordRequest, LoginRequest, SignupRequest } from '@numis/shared';
import { create } from 'zustand';
import { getDb } from '@/db/client';
import { apiRequest } from '@/lib/api';
import { appEnv } from '@/lib/env';
import { accessToken, supabase } from '@/lib/supabase';
import { useSync } from '@/sync/useSync';
import type { ProfileRow } from '@/repos/profiles';
import * as auth from './auth';

type Status = 'loading' | 'signed-out' | 'signed-in';

interface SessionState {
  status: Status;
  profile: ProfileRow | null;
  /** Reads the session saved on this phone. Works without internet. Call once at startup. */
  load(): Promise<void>;
  signUp(input: SignupRequest): Promise<void>;
  signIn(input: LoginRequest): Promise<void>;
  /**
   * HU-23. With changes not uploaded it first tries to sync; if some remain (no internet) it
   * does NOT sign out and returns how many, so the screen can warn "Tienes N cambios sin
   * subir. Si cierras sesión se pierden." and call again with `{ force: true }`.
   */
  signOut(options?: { force?: boolean }): Promise<{ ok: true } | { ok: false; pending: number }>;
  /** HU-61. Needs internet; on success the status becomes 'signed-out'. */
  deleteAccount(confirmUsername: string): Promise<void>;
}

async function deps(): Promise<auth.AuthDeps> {
  return {
    db: await getDb(),
    api: (path, request) => apiRequest(appEnv().apiUrl, path, request),
    storeSession: async (s) => {
      const { error } = await supabase().auth.setSession({ access_token: s.access_token, refresh_token: s.refresh_token });
      if (error) throw error;
    },
    clearSession: async () => {
      await supabase().auth.signOut({ scope: 'local' });
    },
    accessToken,
  };
}

/**
 * Session state for the screens (HU-01, HU-02, RF-AUTH-06). Errors from signUp/signIn
 * are `ApiError` (src/lib/api) or a ZodError if the form data is invalid: show `message`.
 */
export const useSession = create<SessionState>()((set) => ({
  status: 'loading',
  profile: null,
  async load() {
    const profile = auth.currentUser(await getDb());
    set({ status: profile ? 'signed-in' : 'signed-out', profile });
  },
  async signUp(input) {
    set({ status: 'signed-in', profile: await auth.signUp(await deps(), input) });
  },
  async signIn(input) {
    set({ status: 'signed-in', profile: await auth.signIn(await deps(), input) });
  },
  async signOut({ force = false } = {}) {
    const d = await deps();
    if (!force && auth.pendingChanges(d.db) > 0) {
      await useSync.getState().syncNow();
      const pending = auth.pendingChanges(d.db);
      if (pending > 0) return { ok: false, pending };
    }
    await auth.signOut(d);
    set({ status: 'signed-out', profile: null });
    return { ok: true };
  },
  async deleteAccount(confirmUsername) {
    await auth.deleteAccount(await deps(), confirmUsername);
    set({ status: 'signed-out', profile: null });
  },
}));

/** Helpers that don't change the session state (no need for the store). */
export const accountApi = {
  isUsernameAvailable: async (username: string) => auth.isUsernameAvailable(await deps(), username),
  requestPasswordRecovery: async (email: string) => auth.requestPasswordRecovery(await deps(), email),
  changePassword: async (input: ChangePasswordRequest) => auth.changePassword(await deps(), input),
};
