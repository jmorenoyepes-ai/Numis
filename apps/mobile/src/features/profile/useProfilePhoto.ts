import { useMemo } from 'react';
import { useLocalQuery, useLocalWrite, useRepoContext } from '@/features/data/useLocalData';
import { deleteProfilePhoto, photoAvailable, pickProfilePhoto } from '@/lib/profilePhoto';
import { deviceSettingsRepo } from '@/repos/deviceSettings';
import { useSync } from '@/sync/useSync';

/**
 * Ajustes › Perfil and the avatar on Inicio (RF-SET-02). Contract for D:
 * - `uri`: the photo to show, or null → show the initials on `avatar_color`.
 * - `available`: false in an APK without the native modules → hide "Cambiar foto".
 * - `pick()`: opens the gallery (square crop); does nothing if the user cancels.
 * - `remove()`: back to the initials.
 * The change shows at once (it is saved on this phone) and the sync takes it to the user's
 * other phones when there is internet (src/sync/avatar.ts).
 */
export function useProfilePhoto() {
  const ctx = useRepoContext();
  const uri = useLocalQuery((c) => deviceSettingsRepo.profilePhoto(c.db, c.userId), []);
  const write = useLocalWrite();
  return useMemo(
    () => ({
      uri: uri ?? null,
      available: photoAvailable(),
      pick: async (): Promise<void> => {
        if (!ctx) return;
        const saved = await pickProfilePhoto(ctx.userId, uri ?? null);
        if (!saved) return;
        write((c) => {
          deviceSettingsRepo.setProfilePhoto(c.db, c.userId, saved);
          deviceSettingsRepo.setProfilePhotoPending(c.db, c.userId, 'upload');
        });
        void useSync.getState().syncNow();
      },
      remove: (): void => {
        deleteProfilePhoto(uri ?? null);
        write((c) => {
          deviceSettingsRepo.setProfilePhoto(c.db, c.userId, null);
          deviceSettingsRepo.setProfilePhotoPending(c.db, c.userId, 'remove');
        });
        void useSync.getState().syncNow();
      },
    }),
    [ctx, uri, write],
  );
}
