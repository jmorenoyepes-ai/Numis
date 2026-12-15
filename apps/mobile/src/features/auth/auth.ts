import {
  authResponseSchema,
  usernameAvailableResponseSchema,
  type AuthResponse,
  type LoginRequest,
  type Session,
  type SignupRequest,
} from '@numis/shared';
import type { Db } from '@/db/database';
import type { ApiRequest } from '@/lib/api';
import { deviceSettingsRepo } from '@/repos/deviceSettings';
import { profilesRepo, type ProfileRow } from '@/repos/profiles';

/** What the account flows need. `useSession` gives the real ones; tests give fakes. */
export interface AuthDeps {
  db: Db;
  api: <T>(path: string, request?: ApiRequest<T>) => Promise<T>;
  /** Hands the tokens to supabase-js, which keeps them in SecureStore and refreshes them. */
  storeSession(session: Session): Promise<void>;
  clearSession(): Promise<void>;
}

/** Signed-in user known on this phone, or null. Works without internet (RF-AUTH-06). */
export function currentUser(db: Db): ProfileRow | null {
  const id = deviceSettingsRepo.currentUserId(db);
  return id ? (profilesRepo.get(db, id) ?? null) : null;
}

async function finish(deps: AuthDeps, res: AuthResponse): Promise<ProfileRow> {
  await deps.storeSession(res.session);
  const profile = profilesRepo.saveFromServer(deps.db, res.profile);
  deviceSettingsRepo.setCurrentUserId(deps.db, profile.id);
  return profile;
}

/** HU-01 · Crear cuenta. Needs internet. */
export async function signUp(deps: AuthDeps, input: SignupRequest): Promise<ProfileRow> {
  return finish(deps, await deps.api('/auth/signup', { method: 'POST', body: input, schema: authResponseSchema }));
}

/** HU-02 · Iniciar sesión con correo o usuario. Needs internet. */
export async function signIn(deps: AuthDeps, input: LoginRequest): Promise<ProfileRow> {
  return finish(deps, await deps.api('/auth/login', { method: 'POST', body: input, schema: authResponseSchema }));
}

/** RF-AUTH-02 · For the live "¿está libre?" check while typing. */
export async function isUsernameAvailable(deps: Pick<AuthDeps, 'api'>, username: string): Promise<boolean> {
  const query = new URLSearchParams({ u: username }).toString();
  return (await deps.api(`/auth/username-available?${query}`, { schema: usernameAvailableResponseSchema })).available;
}

/** HU-03 · Recuperar contraseña. Always resolves the same, whether the email exists or not. */
export async function requestPasswordRecovery(deps: Pick<AuthDeps, 'api'>, email: string): Promise<void> {
  await deps.api('/auth/recover', { method: 'POST', body: { email } });
}

/**
 * Closes the session on this phone. The full HU-23 (warn about unsynced changes and
 * wipe local data, RF-AUTH-08) comes with the sync engine in Fase 2.
 */
export async function signOut(deps: AuthDeps): Promise<void> {
  await deps.clearSession();
  deviceSettingsRepo.setCurrentUserId(deps.db, null);
  deviceSettingsRepo.setLockMode(deps.db, null);
}
