import { avatarDownloadResponseSchema, avatarUploadResponseSchema, pullResponseSchema, pushResponseSchema } from '@numis/shared';
import { ApiError, apiRequest } from '@/lib/api';
import type { AvatarTransport } from './avatar';
import type { SyncTransport } from './engine';

/** The real transport: /api/v1/sync with the session token (docs/07 › Sincronización). */
export function apiTransport(baseUrl: string, token: () => Promise<string | null>): SyncTransport {
  const auth = async () => {
    const t = await token();
    if (!t) throw new ApiError('UNAUTHORIZED', 'Inicia sesión de nuevo para sincronizar', 401);
    return t;
  };
  return {
    push: async (body) => apiRequest(baseUrl, '/sync/push', { method: 'POST', body, token: await auth(), schema: pushResponseSchema }),
    pull: async (cursor, limit) =>
      apiRequest(baseUrl, `/sync/pull?cursor=${cursor}&limit=${limit}`, { token: await auth(), schema: pullResponseSchema }),
  };
}

/** Profile photo endpoints (docs/07 › Perfil), used by the photo step of the sync. */
export function avatarTransport(baseUrl: string, token: () => Promise<string | null>): AvatarTransport {
  const auth = async () => {
    const t = await token();
    if (!t) throw new ApiError('UNAUTHORIZED', 'Inicia sesión de nuevo para sincronizar', 401);
    return t;
  };
  return {
    uploadTarget: async () => apiRequest(baseUrl, '/me/avatar', { method: 'POST', token: await auth(), schema: avatarUploadResponseSchema }),
    downloadUrl: async (path) =>
      (await apiRequest(baseUrl, `/me/avatar?path=${encodeURIComponent(path)}`, { token: await auth(), schema: avatarDownloadResponseSchema })).url,
    removeAll: async () => apiRequest(baseUrl, '/me/avatar', { method: 'DELETE', token: await auth() }),
  };
}
