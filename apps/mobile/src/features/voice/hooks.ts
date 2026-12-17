import { useMemo } from 'react';
import { useLocalWrite, useRepoContext } from '@/features/data/useLocalData';
import { transactionsRepo } from '@/repos';
import { registerByVoice, type VoiceSource } from './service';

/** For the voice screen (`src/app/bolsillo/voz.tsx`): save what was said, or undo it. */
export function useVoiceRegister() {
  const write = useLocalWrite();
  const ready = useRepoContext() !== null;
  return useMemo(
    () => ({
      /** False while the database opens: wait before saving. */
      ready,
      register: (text: string, from: VoiceSource) => write((ctx) => registerByVoice(ctx, text, from)),
      undo: (id: string) => write((ctx) => transactionsRepo.remove(ctx, id)),
    }),
    [write, ready],
  );
}
