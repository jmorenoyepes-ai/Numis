import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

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
  const [toast, setToast] = useState<{ message: string; onUndo: () => void } | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { undo } = useQuickAdd('expense');

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => clearTimer, [clearTimer]);

  const showUndoToast = useCallback(
    (message: string, onUndo: () => void) => {
      clearTimer();
      setToast({ message, onUndo });
      timerRef.current = setTimeout(() => {
        setToast(null);
      }, UNDO_WINDOW_MS);
    },
    [clearTimer],
  );

  const openQuickAdd = useCallback((type: 'expense' | 'income' = 'expense') => {
    setInitialType(type);
    setSessionKey((k) => k + 1);
    setVisible(true);
  }, []);

  const handleSaved = useCallback(
    (id: string, message: string) => {
      setVisible(false);
      showUndoToast(message, () => undo(id));
    },
    [showUndoToast, undo],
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
        actionLabel={es.common.undo}
        bottomOffset={82}
        onAction={() => {
          toast?.onUndo();
          clearTimer();
          setToast(null);
        }}
        onDismiss={() => {
          clearTimer();
          setToast(null);
        }}
      />
    </QuickAddContext.Provider>
  );
}
