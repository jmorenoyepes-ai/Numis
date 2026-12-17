import { avatarPathFromPrefs, newId, type Profile } from '@numis/shared';
import { beforeEach, describe, expect, it } from 'vitest';
import type { Db } from '@/db/database';
import { createTestDb } from '@/db/testing/node-sqlite';
import { deviceSettingsRepo as settings } from '@/repos/deviceSettings';
import { profilesRepo } from '@/repos/profiles';
import { receiveAvatar, sendAvatar, type AvatarFiles, type AvatarTransport } from './avatar';

const userId = newId();
const profile = (prefs: Record<string, unknown> = {}): Profile => ({
  id: userId,
  username: 'caro.92',
  display_name: 'Caro',
  avatar_color: '#B5562F',
  prefs,
  created_at: '2026-12-15T20:00:00.000Z',
  updated_at: '2026-12-15T20:00:00.000Z',
  server_version: 3,
});
const pathOf = () => `${userId}/${newId()}.jpg`;

let db: Db;
let log: string[];
let transport: AvatarTransport;
let files: AvatarFiles;

beforeEach(async () => {
  db = await createTestDb();
  profilesRepo.saveFromServer(db, profile());
  log = [];
  transport = {
    uploadTarget: async () => {
      const path = pathOf();
      return { path, uploadUrl: `https://storage.test/upload/${path}` };
    },
    downloadUrl: async (path) => `https://storage.test/sign/${path}`,
    removeAll: async () => void log.push('removeAll'),
  };
  files = {
    upload: async (uri, url) => void log.push(`upload ${uri} → ${url}`),
    download: async (url) => {
      log.push(`download ${url}`);
      return `file:///docs/bajada-${log.length}.jpg`;
    },
    remove: (uri) => void (uri && log.push(`remove ${uri}`)),
  };
});

const prefsPath = () => avatarPathFromPrefs(profilesRepo.get(db, userId)?.prefs);

describe('profile photo between phones (RF-SET-02)', () => {
  it('uploads a photo picked here and points prefs.avatar to it, ready for the push', async () => {
    settings.setProfilePhoto(db, userId, 'file:///docs/mia.jpg');
    settings.setProfilePhotoPending(db, userId, 'upload');
    expect(await sendAvatar(db, userId, transport, files)).toBe(true);

    const path = prefsPath();
    expect(path?.startsWith(`${userId}/`)).toBe(true);
    expect(log).toEqual([`upload file:///docs/mia.jpg → https://storage.test/upload/${path}`]);
    expect(profilesRepo.get(db, userId)?.sync_status).toBe('pending');
    expect(settings.profilePhotoPending(db, userId)).toBeNull();
    // after the pull nothing to download: this phone already has it
    expect(await receiveAvatar(db, userId, transport, files)).toBe(false);
  });

  it('removing the photo deletes it in Storage and clears prefs.avatar', async () => {
    profilesRepo.saveFromServer(db, profile({ avatar: { path: pathOf() }, theme: 'dark' }));
    settings.setProfilePhotoPending(db, userId, 'remove');
    await sendAvatar(db, userId, transport, files);
    expect(log).toEqual(['removeAll']);
    expect(profilesRepo.get(db, userId)?.prefs).toEqual({ theme: 'dark' });
  });

  it('downloads the photo another phone set, and deletes the old local one', async () => {
    settings.setProfilePhoto(db, userId, 'file:///docs/vieja.jpg');
    const path = pathOf();
    profilesRepo.saveFromServer(db, profile({ avatar: { path } })); // arrived with the pull
    expect(await receiveAvatar(db, userId, transport, files)).toBe(true);
    expect(log).toEqual([`download https://storage.test/sign/${path}`, 'remove file:///docs/vieja.jpg']);
    expect(settings.profilePhoto(db, userId)).toBe('file:///docs/bajada-1.jpg');
    expect(await receiveAvatar(db, userId, transport, files)).toBe(false); // only once
  });

  it('removes the local photo when another phone removed it', async () => {
    const path = pathOf();
    settings.setProfilePhoto(db, userId, 'file:///docs/vieja.jpg');
    settings.setProfilePhotoRemote(db, userId, path);
    expect(await receiveAvatar(db, userId, transport, files)).toBe(true);
    expect(settings.profilePhoto(db, userId)).toBeNull();
  });

  it('a change made here and not sent yet wins over the server', async () => {
    settings.setProfilePhoto(db, userId, 'file:///docs/mia.jpg');
    settings.setProfilePhotoPending(db, userId, 'upload');
    profilesRepo.saveFromServer(db, profile({ avatar: { path: pathOf() } }));
    expect(await receiveAvatar(db, userId, transport, files)).toBe(false);
    expect(settings.profilePhoto(db, userId)).toBe('file:///docs/mia.jpg');
  });

  it('a failed upload keeps it pending for the next cycle', async () => {
    settings.setProfilePhoto(db, userId, 'file:///docs/mia.jpg');
    settings.setProfilePhotoPending(db, userId, 'upload');
    files.upload = async () => {
      throw new Error('sin internet');
    };
    await expect(sendAvatar(db, userId, transport, files)).rejects.toThrow('sin internet');
    expect(settings.profilePhotoPending(db, userId)).toBe('upload');
    expect(prefsPath()).toBeNull();
  });
});
