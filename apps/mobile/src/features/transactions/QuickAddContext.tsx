import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

import { useRoundup } from '@/features/smart/hooks';
import { type RoundupProposal } from '@/features/smart/service';
import { UNDO_WINDOW_MS, useQuickAdd } from '@/features/transactions/hooks';
import { es } from '@/i18n/es';
import { Toast } from '@/ui';
import { QuickAddSheet } from './QuickAddSheet';

interface QuickAddContextValue {
  openQuickAdd: (initialType?: 'expense' | 'income') => void;
  showUndoToast: (message: string, onUndo: () => void) => void;
}

const QuickAddContext = createContext<QuickAddContextValue>({
  openQuickAdd: () => undefined,
  showUndoToast: () => undefined,
});

export function useQuickAddModal() {
  return useContext(QuickAddContext);
}

export function QuickAddProvider({ children }: { children: React.ReactNode }) {
  const [sessionKey, setSessionKey] = useState(0);
  const [visible, setVisible] = useState(false);
  const [initialType, setInitialType] = useState<'expense' | 'income'>('expense');
  const [toast, setToast] = useState<{
    message: string;
    actionLabel: string;
    onAction: () => void;
  } | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { undo } = useQuickAdd('expense');
  const { send: sendRoundup } = useRoundup();

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => clearTimer, [clearTimer]);

  const showActionToast = useCallback(
    (message: string, actionLabel: string, onAction: () => void) => {
      clearTimer();
      setToast({ message, actionLabel, onAction });
      timerRef.current = setTimeout(() => {
        setToast(null);
      }, UNDO_WINDOW_MS);
    },
    [clearTimer],
  );

  const showUndoToast = useCallback(
    (message: string, onUndo: () => void) => {
      showActionToast(message, es.common.undo, onUndo);
    },
    [showActionToast],
  );

  const openQuickAdd = useCallback((type: 'expense' | 'income' = 'expense') => {
    setInitialType(type);
    setSessionKey((k) => k + 1);
    setVisible(true);
  }, []);

  const handleSaved = useCallback(
    (id: string, message: string, roundup: RoundupProposal | null) => {
      setVisible(false);
      if (roundup) {
        showActionToast(roundup.text, 'Sí, mándalo', () => {
          const sentMsg = sendRoundup(roundup, id);
          showActionToast(sentMsg, es.common.undo, () => undo(id));
        });
        return;
      }
      showUndoToast(message, () => undo(id));
    },
    [sendRoundup, showActionToast, showUndoToast, undo],
  );

  return (
    <QuickAddContext.Provider value={{ openQuickAdd, showUndoToast }}>
      {children}
      <QuickAddSheet
        key={sessionKey}
        visible={visible}
        initialType={initialType}
        onClose={() => setVisible(false)}
        onSaved={handleSaved}
      />
      <Toast
        visible={toast !== null}
        message={toast?.message ?? ''}
        actionLabel={toast?.actionLabel ?? es.common.undo}
        bottomOffset={82}
        onAction={() => {
          clearTimer();
          const fn = toast?.onAction;
          setToast(null);
          fn?.();
        }}
        onDismiss={() => {
          clearTimer();
          setToast(null);
        }}
      />
    </QuickAddContext.Provider>
  );
}
