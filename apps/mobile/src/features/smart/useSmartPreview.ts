import { useState } from 'react';

export interface BudgetPreviewItem {
  id: string;
  categoryName: string;
  period: 'weekly' | 'monthly';
  limit: number;
  spent: number;
}

export interface RecurringPreviewItem {
  id: string;
  title: string;
  type: 'expense' | 'income';
  amount: number;
  cadence: 'daily' | 'weekly' | 'biweekly' | 'monthly';
  nextDate: string;
  mode: 'auto' | 'confirm';
  pendingConfirm?: boolean;
}

export type RoundupMode = 'ask' | 'auto' | 'off';

/**
 * UI-only preview contracts for Fase 5 (docs/12 › Cómo trabajar en paralelo sin pisarse).
 * Parte L will replace these with real SQLite + shared/calc hooks in Fase 5.
 */
export function useSmartHomePreview() {
  return {
    availableToday: 23400,
    spentToday: 8600,
    hormigaWeek: 38000,
    hormigaCount: 14,
    hormigaYearly: 1976000,
  };
}

export function useBudgetsPreview() {
  const [items, setItems] = useState<BudgetPreviewItem[]>([
    { id: 'b1', categoryName: 'Comida', period: 'monthly', limit: 450000, spent: 378000 },
    { id: 'b2', categoryName: 'Transporte', period: 'monthly', limit: 180000, spent: 96000 },
    { id: 'b3', categoryName: 'Antojos', period: 'weekly', limit: 40000, spent: 44000 },
  ]);

  const addBudget = (input: Omit<BudgetPreviewItem, 'id' | 'spent'>) => {
    setItems((prev) => [...prev, { ...input, id: `b-${Date.now()}`, spent: 0 }]);
  };

  return { items, addBudget };
}

export function useRecurringPreview() {
  const [items, setItems] = useState<RecurringPreviewItem[]>([
    {
      id: 'r1',
      title: 'Arriendo',
      type: 'expense',
      amount: 800000,
      cadence: 'monthly',
      nextDate: 'Día 5 de cada mes',
      mode: 'confirm',
      pendingConfirm: true,
    },
    {
      id: 'r2',
      title: 'Plan celular',
      type: 'expense',
      amount: 45000,
      cadence: 'monthly',
      nextDate: 'Día 15 de cada mes',
      mode: 'auto',
    },
    {
      id: 'r3',
      title: 'Salario',
      type: 'income',
      amount: 1500000,
      cadence: 'biweekly',
      nextDate: 'Cada 15 días',
      mode: 'auto',
    },
  ]);

  const confirmPending = (id: string) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, pendingConfirm: false } : item)),
    );
  };

  const addRecurring = (input: Omit<RecurringPreviewItem, 'id'>) => {
    setItems((prev) => [...prev, { ...input, id: `r-${Date.now()}` }]);
  };

  return { items, confirmPending, addRecurring };
}

export function useRoundupPreview() {
  const [mode, setMode] = useState<RoundupMode>('ask');
  const [step, setStep] = useState<500 | 1000 | 5000>(1000);
  return { mode, setMode, step, setStep };
}
