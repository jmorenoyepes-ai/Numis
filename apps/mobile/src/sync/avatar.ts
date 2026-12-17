import { avatarPathFromPrefs, type AvatarUploadResponse } from '@numis/shared';
import type { Db } from '@/db/database';
import { deviceSettingsRepo as settings } from '@/repos/deviceSettings';
import { profilesRepo } from '@/repos/profiles';

/*
 * Profile photo between phones (RF-SET-02, docs/06 › Foto de perfil). The photo itself is a
 * file in Supabase Storage; what syncs is `profiles.prefs.avatar.path`, through the normal
 * push/pull. Each cycle:
 *   1. `sendAvatar` (before push): a photo picked or removed on this phone is uploaded to a
 *      signed URL (or deleted) and `prefs.avatar` is updated, so the push carries it.
 *   2. `receiveAvatar` (after pull): if `prefs.avatar` now points somewhere else (another
 *      phone changed it), the new photo is downloaded, or the local one removed.
 * A change made here and not sent yet always wins over what came from the server.
 */

export interface AvatarTransport {
  uploadTarget(): Promise<AvatarUploadResponse>;
  downloadUrl(path: string): Promise<string>;
  removeAll(): Promise<void>;
}

export interface AvatarFiles {
  upload(uri: string, url: string): Promise<void>;
  /** Saves the photo in the app's documents and returns its uri. */
  download(url: string, userId: string): Promise<string>;
  remove(uri: string | null): void;
}

/** Step 1. Returns true if it changed something. */
export async function sendAvatar(db: Db, userId: string, transport: AvatarTransport, files: AvatarFiles): Promise<boolean> {
  const pending = settings.profilePhotoPending(db, userId);
  if (pending === null) return false;

  if (pending === 'upload') {
    const uri = settings.profilePhoto(db, userId);
    if (!uri) {
      settings.setProfilePhotoPending(db, userId, null);
      return false;
    }
    const target = await transport.uploadTarget();
    await files.upload(uri, target.uploadUrl);
    profilesRepo.updatePrefs(db, userId, { avatar: { path: target.path } });
    settings.setProfilePhotoRemote(db, userId, target.path);
    // Another photo picked while this one was uploading goes in the next cycle.
    if (settings.profilePhoto(db, userId) === uri) settings.setProfilePhotoPending(db, userId, null);
    return true;
  }

  await transport.removeAll();
  profilesRepo.updatePrefs(db, userId, { avatar: undefined });
  settings.setProfilePhotoRemote(db, userId, null);
  if (settings.profilePhotoPending(db, userId) === 'remove') settings.setProfilePhotoPending(db, userId, null);
  return true;
}

/** Step 2. Returns true if the photo shown on this phone changed. */
export async function receiveAvatar(db: Db, userId: string, transport: AvatarTransport, files: AvatarFiles): Promise<boolean> {
  if (settings.profilePhotoPending(db, userId) !== null) return false;
  const profile = profilesRepo.get(db, userId);
  if (!profile) return false;
  const wanted = avatarPathFromPrefs(profile.prefs);
  if (wanted === settings.profilePhotoRemote(db, userId)) return false;

  const old = settings.profilePhoto(db, userId);
  const uri = wanted === null ? null : await files.download(await transport.downloadUrl(wanted), userId);
  files.remove(old);
  settings.setProfilePhoto(db, userId, uri);
  settings.setProfilePhotoRemote(db, userId, wanted);
  return true;
}
