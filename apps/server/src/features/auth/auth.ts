import {
  loginRequestSchema,
  recoverRequestSchema,
  signupRequestSchema,
  usernameSchema,
  type AuthResponse,
  type UsernameAvailableResponse,
} from '@numis/shared';
import { ApiHttpError } from '@/lib/http';
import type { AuthBackend } from './backend';

const invalidCredentials = () =>
  new ApiHttpError(401, 'INVALID_CREDENTIALS', 'Correo, usuario o contraseña incorrectos');

/** GET /auth/username-available (RF-AUTH-02). */
export async function usernameAvailable(
  rawUsername: string | null,
  backend: AuthBackend,
): Promise<UsernameAvailableResponse> {
  const username = usernameSchema.parse(rawUsername ?? '');
  return { available: (await backend.findProfileByUsername(username)) === null };
}

/**
 * POST /auth/signup (RF-AUTH-01..03). Creates the Auth user and its profile together:
 * if the profile fails, the user is deleted so no half-created account remains.
 */
export async function signup(body: unknown, backend: AuthBackend): Promise<AuthResponse> {
  const input = signupRequestSchema.parse(body);

  if (await backend.findProfileByUsername(input.username)) {
    throw new ApiHttpError(409, 'USERNAME_TAKEN', 'Ese usuario ya está pedido');
  }

  const created = await backend.createUser(input.email, input.password, {
    version: input.acceptedPolicyVersion,
    accepted_at: new Date().toISOString(),
  });
  if (created === 'EMAIL_TAKEN') {
    throw new ApiHttpError(409, 'EMAIL_TAKEN', 'Ya existe una cuenta con ese correo');
  }

  let profile;
  try {
    profile = await backend.insertProfile({
      id: created.id,
      username: input.username,
      display_name: input.displayName,
    });
  } catch (error) {
    await backend.deleteUser(created.id);
    throw error;
  }
  if (profile === 'USERNAME_TAKEN') {
    // Otra persona tomó el usuario entre la verificación y la inserción.
    await backend.deleteUser(created.id);
    throw new ApiHttpError(409, 'USERNAME_TAKEN', 'Ese usuario ya está pedido');
  }

  const signedIn = await backend.signIn(input.email, input.password);
  if (!signedIn) throw new Error('No se pudo iniciar sesión con la cuenta recién creada');
  return { session: signedIn.session, profile };
}

/**
 * POST /auth/login (RF-AUTH-04). Accepts email or username, and answers the same
 * error whether the account doesn't exist or the password is wrong.
 */
export async function login(body: unknown, backend: AuthBackend): Promise<AuthResponse> {
  const { identifier, password } = loginRequestSchema.parse(body);

  let email: string | null = identifier;
  if (!identifier.includes('@')) {
    const username = usernameSchema.safeParse(identifier);
    if (!username.success) throw invalidCredentials();
    const profile = await backend.findProfileByUsername(username.data);
    email = profile ? await backend.getEmail(profile.id) : null;
  }
  if (!email) throw invalidCredentials();

  const signedIn = await backend.signIn(email, password);
  if (!signedIn) throw invalidCredentials();

  const profile = await backend.getProfile(signedIn.userId);
  if (!profile) throw new Error(`El usuario ${signedIn.userId} no tiene perfil`);
  return { session: signedIn.session, profile };
}

/** POST /auth/recover (RF-AUTH-05). Never reveals whether the email exists. */
export async function recover(body: unknown, backend: AuthBackend): Promise<void> {
  const { email } = recoverRequestSchema.parse(body);
  try {
    await backend.sendPasswordRecovery(email);
  } catch (error) {
    console.error('[auth] no se pudo enviar el correo de recuperación', error);
  }
}
