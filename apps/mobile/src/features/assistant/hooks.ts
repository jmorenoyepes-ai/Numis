import { useCallback } from 'react';
import { useRepoContext } from '@/features/data/useLocalData';
import { usePrivacySettings } from '@/features/pocketMode/hooks';
import { answerQuestion, type AssistantAnswer } from './service';

/** "Pregúntale a Numis" (HU-90): answers right away from SQLite. Null until the database is open. */
export function useAssistant() {
  const ctx = useRepoContext();
  const { hideAmounts } = usePrivacySettings();
  const ask = useCallback(
    (question: string): AssistantAnswer | null => (ctx ? answerQuestion(ctx, question, new Date(), { hideAmounts: hideAmounts ?? false }) : null),
    [ctx, hideAmounts],
  );
  return { ready: ctx !== null, ask };
}
