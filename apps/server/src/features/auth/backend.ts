import type { PrivacyConsent, Profile, Session } from '@numis/shared';

/**
 * What the auth endpoints need from Supabase. The real implementation lives in
 * `supabase-backend.ts`; tests use an in-memory fake, so the rules can be tested
 * without a database.
 */
export interface AuthBackend {
  findProfileByUsername(username: string): Promise<Profile | null>;
  getProfile(userId: string): Promise<Profile | null>;
  getEmail(userId: string): Promise<string | null>;
  /** Creates a confirmed user, recording which privacy policy they accepted and when (RNF-18). */
  createUser(
    email: string,
    password: string,
    consent: PrivacyConsent,
  ): Promise<{ id: string } | 'EMAIL_TAKEN'>;
  /** Cleanup of a half-created signup: logs errors, never throws. */
  deleteUser(userId: string): Promise<void>;
  /** RF-AUTH-09: deletes the Auth user; every table goes with it (on delete cascade). Throws on error. */
  deleteAccount(userId: string): Promise<void>;
  updatePassword(userId: string, newPassword: string): Promise<void>;
  insertProfile(profile: NewProfile): Promise<Profile | 'USERNAME_TAKEN'>;
  /** Returns null for wrong email/password. */
  signIn(email: string, password: string): Promise<{ userId: string; session: Session } | null>;
  sendPasswordRecovery(email: string): Promise<void>;
  /** New session from a refresh token (web cookies); null if it is no longer valid. */
  refreshSession(refreshToken: string): Promise<{ userId: string; session: Session } | null>;
}

export interface NewProfile {
  id: string;
  username: string;
  display_name: string;
}
