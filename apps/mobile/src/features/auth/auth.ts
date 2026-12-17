import {
  authResponseSchema,
  usernameAvailableResponseSchema,
  type AuthResponse,
  type LoginRequest,
  changePasswordRequestSchema,
  type ChangePasswordRequest,
  type Session,
  type SignupRequest,
} from '@numis/shared';
import type { Db } from '@/db/database';
import { ApiError, type ApiRequest } from '@/lib/api';
import { deviceSettingsRepo } from '@/repos/deviceSettings';
import { profilesRepo, type ProfileRow } from '@/repos/profiles';
import { syncSummary, wipeLocalData } from '@/sync/engine';

/** What the account flows need. `useSession` gives the real ones; tests give fakes. */
export interface AuthDeps {
  db: Db;
  api: <T>(path: string, request?: ApiRequest<T>) => Promise<T>;
  /** Hands the tokens to supabase-js, which keeps them in SecureStore and refreshes them. */
  storeSession(session: Session): Promise<void>;
  clearSession(): Promise<void>;
  /** Current access token, or null without session. Needed by the account endpoints. */
  accessToken(): Promise<string | null>;
}

/** Signed-in user known on this phone, or null. Works without internet (RF-AUTH-06). */
export function currentUser(db: Db): ProfileRow | null {
  const id = deviceSettingsRepo.currentUserId(db);
  return id ? (profilesRepo.get(db, id) ?? null) : null;
}

async function finish(deps: AuthDeps, res: AuthResponse): Promise<ProfileRow> {
  await deps.storeSession(res.session);
  // Data of another account left on this phone (a sign-out that did not finish) never mixes in.
  const previous = deviceSettingsRepo.currentUserId(deps.db);
  if (previous !== null && previous !== res.profile.id) {
    wipeLocalData(deps.db);
    deviceSettingsRepo.setNeedsOnboarding(deps.db, false);
  }
  const profile = profilesRepo.saveFromServer(deps.db, res.profile);
  deviceSettingsRepo.setCurrentUserId(deps.db, profile.id);
  return profile;
}

/** HU-01 · Crear cuenta. Needs internet. */
export async function signUp(deps: AuthDeps, input: SignupRequest): Promise<ProfileRow> {
  const profile = await finish(deps, await deps.api('/auth/signup', { method: 'POST', body: input, schema: authResponseSchema }));
  deviceSettingsRepo.setNeedsOnboarding(deps.db, true);
  return profile;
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
 * HU-23 · Closes the session and erases this account's data from the phone (docs/06 › Cierre
 * de sesión). Check `pendingChanges` first: what was not uploaded is lost.
 */
export async function signOut(deps: AuthDeps): Promise<void> {
  await deps.clearSession();
  deviceSettingsRepo.setCurrentUserId(deps.db, null);
  deviceSettingsRepo.setLockMode(deps.db, null);
  wipeLocalData(deps.db);
  deviceSettingsRepo.setNeedsOnboarding(deps.db, false);
}

/** Changes not uploaded yet (RF-AUTH-08: warn before signing out). */
export function pendingChanges(db: Db): number {
  const { pending, errors } = syncSummary(db);
  return pending + errors.length; // rejected rows are lost too
}

async function requireToken(deps: AuthDeps): Promise<string> {
  const token = await deps.accessToken();
  if (!token) throw new ApiError('UNAUTHORIZED', 'Tu sesión venció. Cierra sesión y vuelve a entrar.', 401);
  return token;
}

/** HU-62 · Cambiar contraseña (RF-SET-03). Needs internet; the session stays open. */
export async function changePassword(deps: AuthDeps, input: ChangePasswordRequest): Promise<void> {
  const body = changePasswordRequestSchema.parse(input);
  await deps.api('/me/password', { method: 'POST', body, token: await requireToken(deps) });
}

/**
 * HU-61 · Eliminar cuenta (RF-AUTH-09). Needs internet. The server deletes every row; then the
 * phone forgets the session and its data, like signing out. Nothing pending is uploaded first:
 * it would be deleted anyway.
 */
export async function deleteAccount(deps: AuthDeps, confirmUsername: string): Promise<void> {
  await deps.api('/me', { method: 'DELETE', body: { confirmUsername }, token: await requireToken(deps) });
  await signOut(deps);
}
