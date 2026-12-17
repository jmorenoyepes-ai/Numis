import { supabaseAdmin } from '@/lib/supabase';
import { avatarPathFromPrefs } from '@numis/shared';
import { AVATAR_BUCKET } from './avatar';
import type { AvatarBackend } from './backend';

const bucket = () => supabaseAdmin().storage.from(AVATAR_BUCKET);

export const supabaseAvatarBackend: AvatarBackend = {
  async createUploadUrl(path) {
    const { data, error } = await bucket().createSignedUploadUrl(path);
    if (error) throw error;
    return data.signedUrl;
  },
  async createDownloadUrl(path, expiresInSeconds) {
    const { data, error } = await bucket().createSignedUrl(path, expiresInSeconds);
    if (error) throw error;
    return data.signedUrl;
  },
  async list(userId) {
    const { data, error } = await bucket().list(userId, { limit: 100 });
    if (error) throw error;
    return data.map((f) => f.name);
  },
  async remove(paths) {
    const { error } = await bucket().remove(paths);
    if (error) throw error;
  },
  async currentPath(userId) {
    const { data, error } = await supabaseAdmin().from('profiles').select('prefs').eq('id', userId).maybeSingle();
    if (error) throw error;
    return avatarPathFromPrefs(data?.prefs);
  },
};
