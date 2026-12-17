import { avatarPathFromPrefs, avatarUploadResponseSchema, newId } from '@numis/shared';
import { describe, expect, it } from 'vitest';
import { ZodError } from 'zod';
import { ApiHttpError } from '@/lib/http';
import { avatarDownloadUrl, avatarUploadUrl, removeAllAvatars } from './avatar';
import type { AvatarBackend } from './backend';

/** In-memory Storage: path → exists, plus the path each profile points to. */
function fakeStorage() {
  const files = new Set<string>();
  const current = new Map<string, string>();
  const backend: AvatarBackend = {
    createUploadUrl: async (path) => {
      files.add(path);
      return `https://storage.test/upload/${path}?token=t`;
    },
    createDownloadUrl: async (path, seconds) => `https://storage.test/sign/${path}?expires=${seconds}`,
    list: async (userId) => [...files].filter((p) => p.startsWith(`${userId}/`)).map((p) => p.slice(userId.length + 1)),
    remove: async (paths) => paths.forEach((p) => files.delete(p)),
    currentPath: async (userId) => current.get(userId) ?? null,
  };
  return { backend, files, current };
}

const ana = newId();
const beto = newId();

describe('profile photo (RF-SET-02)', () => {
  it('gives a new path inside the user folder and a signed upload URL', async () => {
    const s = fakeStorage();
    const res = avatarUploadResponseSchema.parse(await avatarUploadUrl(ana, s.backend));
    expect(res.path.startsWith(`${ana}/`)).toBe(true);
    expect(res.uploadUrl).toContain(res.path);
  });

  it('keeps only the current photo when a new one is requested', async () => {
    const s = fakeStorage();
    const first = await avatarUploadUrl(ana, s.backend);
    s.current.set(ana, first.path);
    const second = await avatarUploadUrl(ana, s.backend); // uploaded, then replaced
    await avatarUploadUrl(ana, s.backend);
    expect(s.files.has(first.path)).toBe(true);
    expect(s.files.has(second.path)).toBe(false);
  });

  it('signs downloads only for the caller own folder', async () => {
    const s = fakeStorage();
    const path = `${ana}/${newId()}.jpg`;
    expect((await avatarDownloadUrl(ana, path, s.backend)).url).toContain('expires=3600');
    const error = await avatarDownloadUrl(beto, path, s.backend).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiHttpError);
    expect(error).toMatchObject({ status: 403, code: 'FORBIDDEN' });
    await expect(avatarDownloadUrl(ana, '../otra/cosa.jpg', s.backend)).rejects.toThrow(ZodError);
    await expect(avatarDownloadUrl(ana, null, s.backend)).rejects.toThrow(ZodError);
  });

  it('removes every photo of a user and nobody else', async () => {
    const s = fakeStorage();
    await avatarUploadUrl(ana, s.backend);
    const b = await avatarUploadUrl(beto, s.backend);
    await removeAllAvatars(ana, s.backend);
    expect([...s.files]).toEqual([b.path]);
  });

  it('reads the path from prefs and ignores anything malformed', () => {
    const path = `${ana}/${newId()}.jpg`;
    expect(avatarPathFromPrefs({ avatar: { path } })).toBe(path);
    expect(avatarPathFromPrefs({ avatar: { path: 'http://x' } })).toBeNull();
    expect(avatarPathFromPrefs({})).toBeNull();
    expect(avatarPathFromPrefs(null)).toBeNull();
  });
});
