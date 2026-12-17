import { useMemo } from 'react';
import { useLocalQuery, useLocalWrite, useRepoContext } from '@/features/data/useLocalData';
import { deleteProfilePhoto, photoAvailable, pickProfilePhoto } from '@/lib/profilePhoto';
import { deviceSettingsRepo } from '@/repos/deviceSettings';

/**
 * Ajustes › Perfil and the avatar on Inicio (RF-SET-02). Contract for D:
 * - `uri`: the photo to show, or null → show the initials on `avatar_color`.
 * - `available`: false in an APK without the native modules → hide "Cambiar foto".
 * - `pick()`: opens the gallery (square crop); does nothing if the user cancels.
 * - `remove()`: back to the initials.
 * Only on this phone; it doesn't sync yet (Fase 6).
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
        if (saved) write((c) => deviceSettingsRepo.setProfilePhoto(c.db, c.userId, saved));
      },
      remove: (): void => {
        deleteProfilePhoto(uri ?? null);
        write((c) => deviceSettingsRepo.setProfilePhoto(c.db, c.userId, null));
      },
    }),
    [ctx, uri, write],
  );
}
