import { changePasswordRequestSchema, deleteAccountRequestSchema } from '@numis/shared';
import { ApiHttpError } from '@/lib/http';
import type { AuthUser } from '@/lib/auth';
import { removeAllAvatars } from '@/features/profile/avatar';
import type { AvatarBackend } from '@/features/profile/backend';
import type { AuthBackend } from './backend';

/**
 * POST /me/password (RF-SET-03, HU-62). The current password is checked again, so a
 * phone left unlocked can't be used to take over the account.
 */
export async function changePassword(user: AuthUser, body: unknown, backend: AuthBackend): Promise<void> {
  const { currentPassword, newPassword } = changePasswordRequestSchema.parse(body);
  const email = user.email ?? (await backend.getEmail(user.id));
  if (!email) throw new ApiHttpError(404, 'NOT_FOUND', 'No encontramos tu cuenta');
  const signedIn = await backend.signIn(email, currentPassword);
  if (!signedIn || signedIn.userId !== user.id) {
    throw new ApiHttpError(401, 'INVALID_CREDENTIALS', 'Tu contraseña actual no es correcta');
  }
  await backend.updatePassword(user.id, newPassword);
}

/**
 * DELETE /me (RF-AUTH-09, HU-61). The user types their username to confirm. Deleting the
 * Auth user removes every row of theirs (all tables are `on delete cascade`).
 */
export async function deleteAccount(user: AuthUser, body: unknown, backend: AuthBackend, avatars?: AvatarBackend): Promise<void> {
  const { confirmUsername } = deleteAccountRequestSchema.parse(body);
  const profile = await backend.getProfile(user.id);
  if (!profile) throw new ApiHttpError(404, 'NOT_FOUND', 'No encontramos tu cuenta');
  if (profile.username !== confirmUsername.replace(/^@/, '')) {
    throw new ApiHttpError(400, 'VALIDATION_ERROR', 'El usuario no coincide', {
      issues: [{ path: 'confirmUsername', message: 'Escribe tu usuario tal cual' }],
    });
  }
  if (avatars) {
    // Storage is not covered by the cascade. A failure here must not keep the account alive.
    await removeAllAvatars(user.id, avatars).catch((error: unknown) => console.error('[account] no se pudieron borrar las fotos', error));
  }
  await backend.deleteAccount(user.id);
}
