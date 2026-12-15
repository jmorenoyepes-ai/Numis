import type { LoginRequest, SignupRequest } from '@numis/shared';
import { create } from 'zustand';
import { getDb } from '@/db/client';
import { apiRequest } from '@/lib/api';
import { appEnv } from '@/lib/env';
import { supabase } from '@/lib/supabase';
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
  signOut(): Promise<void>;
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
  async signOut() {
    await auth.signOut(await deps());
    set({ status: 'signed-out', profile: null });
  },
}));

/** Helpers that don't change the session state (no need for the store). */
export const accountApi = {
  isUsernameAvailable: async (username: string) => auth.isUsernameAvailable(await deps(), username),
  requestPasswordRecovery: async (email: string) => auth.requestPasswordRecovery(await deps(), email),
};
