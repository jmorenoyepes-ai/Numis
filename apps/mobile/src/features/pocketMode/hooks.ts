import { useMemo } from 'react';
import { useLocalQuery, useLocalWrite } from '@/features/data/useLocalData';
import type { MovementKind, QuickAddInput } from '@/features/transactions/service';
import { deviceSettingsRepo } from '@/repos/deviceSettings';
import { transactionsRepo } from '@/repos';
import { pocketModeOptions, registerFavoriteInPocketMode, savePocketMode } from './service';

/**
 * The pocket mode screen (`src/app/bolsillo/registro.tsx`). No balance, list or report: only
 * names and the fixed price of each favorite.
 * Saving doesn't unlock: after "Listo ✓", "Desbloquear para ver más" opens the lock.
 */
export function usePocketMode(type: MovementKind) {
  const options = useLocalQuery((ctx) => pocketModeOptions(ctx, type), [type]);
  const write = useLocalWrite();
  return useMemo(
    () => ({
      options,
      save: (input: Omit<QuickAddInput, 'source' | 'occurredAt' | 'type'>) => {
        const { transaction, message } = write((ctx) => savePocketMode(ctx, { ...input, type }));
        return { id: transaction.id, message };
      },
      registerFavorite: (id: string) => {
        const { transaction, message } = write((ctx) => registerFavoriteInPocketMode(ctx, id));
        return { id: transaction.id, message };
      },
      undo: (id: string) => write((ctx) => transactionsRepo.remove(ctx, id)),
    }),
    [options, write, type],
  );
}

/** Ajustes › Seguridad (RF-SET-04): pocket mode on/off and hide amounts. Only this phone. */
export function usePrivacySettings() {
  const settings = useLocalQuery(
    (ctx) => ({ pocketMode: deviceSettingsRepo.pocketModeEnabled(ctx.db), hideAmounts: deviceSettingsRepo.hideAmounts(ctx.db) }),
    [],
  );
  const write = useLocalWrite();
  return useMemo(
    () => ({
      ...settings,
      ready: settings !== undefined,
      setPocketMode: (enabled: boolean) => write((ctx) => deviceSettingsRepo.setPocketModeEnabled(ctx.db, enabled)),
      setHideAmounts: (hide: boolean) => write((ctx) => deviceSettingsRepo.setHideAmounts(ctx.db, hide)),
    }),
    [settings, write],
  );
}
