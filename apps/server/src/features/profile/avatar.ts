import { avatarPathSchema, newId, type AvatarDownloadResponse, type AvatarUploadResponse } from '@numis/shared';
import { ApiHttpError } from '@/lib/http';
import type { AvatarBackend } from './backend';

export const AVATAR_BUCKET = 'avatars';
const DOWNLOAD_SECONDS = 3600;

/**
 * POST /me/avatar (RF-SET-02). Gives a fresh path in the user's folder and a signed URL to
 * upload it. Older photos in the folder, except the one the profile points to now, are deleted,
 * so at most two files per user exist (the current one and the one being uploaded).
 */
export async function avatarUploadUrl(userId: string, backend: AvatarBackend): Promise<AvatarUploadResponse> {
  const current = await backend.currentPath(userId);
  const stale = (await backend.list(userId)).map((name) => `${userId}/${name}`).filter((p) => p !== current);
  if (stale.length > 0) await backend.remove(stale);

  const path = `${userId}/${newId()}.jpg`;
  return { path, uploadUrl: await backend.createUploadUrl(path) };
}

/** GET /me/avatar?path=… Only paths inside the caller's own folder (another phone of theirs set it). */
export async function avatarDownloadUrl(userId: string, rawPath: string | null, backend: AvatarBackend): Promise<AvatarDownloadResponse> {
  const path = avatarPathSchema.parse(rawPath ?? '');
  if (!path.startsWith(`${userId}/`)) throw new ApiHttpError(403, 'FORBIDDEN', 'Esa foto no es tuya');
  return { url: await backend.createDownloadUrl(path, DOWNLOAD_SECONDS) };
}

/** Deletes every photo of the user (RF-AUTH-09: deleting the account leaves nothing). */
export async function removeAllAvatars(userId: string, backend: AvatarBackend): Promise<void> {
  const paths = (await backend.list(userId)).map((name) => `${userId}/${name}`);
  if (paths.length > 0) await backend.remove(paths);
}
