import { parseCalendarDate } from '@numis/shared';
import { useMemo } from 'react';
import { useLocalQuery, useLocalWrite } from '@/features/data/useLocalData';
import { quickAddDefaults } from '@/features/transactions/service';
import { categoriesRepo, goalsRepo, recurringRepo, RepoError, type RepoContext } from '@/repos';
import { sameName } from '@/repos/base';
import { useAntExpenses, useAvailableToday, useBudgetActions, useBudgets, useRecurring, useRecurringActions, useSmartPrefs } from './hooks';

/*
 * Contracts of the Fase 5 screens (docs/12 › Cómo trabajar en paralelo sin pisarse).
 * D wrote them with sample data; L now backs them with SQLite and shared/calc, keeping the
 * same names and shapes so the screens didn't change. Actions never throw: they return
 * `{ ok: false, message }` so a screen can show it (or ignore it).
 */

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

export type ActionResult = { ok: true } | { ok: false; message: string };

function attempt(run: () => void): ActionResult {
  try {
    run();
    return { ok: true };
  } catch (e) {
    return { ok: false, message: e instanceof RepoError ? e.message : 'No pudimos guardarlo. Revisa los datos.' };
  }
}

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
/** "Próximo: 5 ene" · "En pausa" · "Ya terminó". */
function nextText(next: string | null, paused: boolean): string {
  if (paused) return 'En pausa';
  if (next === null) return 'Ya terminó';
  const date = parseCalendarDate(next);
  return `Próximo: ${date.getDate()} ${MONTHS[date.getMonth()]}`;
}

/** Inicio: "Disponible hoy" (HU-52) and ant expenses of the week (HU-51). Zeros while loading. */
export function useSmartHomePreview() {
  const available = useAvailableToday();
  const ants = useAntExpenses();
  return {
    availableToday: available?.available ?? 0,
    /** "Hoy ya te pasaste $ X" when > 0 (available is 0 then). */
    overspentToday: available?.overspent ?? 0,
    spentToday: available?.spentToday ?? 0,
    hormigaWeek: ants?.total ?? 0,
    hormigaCount: ants?.count ?? 0,
    hormigaYearly: ants?.yearly ?? 0,
  };
}

/** Expense category with that name, created if the user typed a new one. */
function expenseCategoryNamed(ctx: RepoContext, name: string) {
  const existing = categoriesRepo.list(ctx, { kind: 'expense' }).find((c) => sameName(c.name, name));
  return existing ?? categoriesRepo.create(ctx, { name: name.trim(), kind: 'expense', icon: 'Tag', color: '#B5562F' });
}

/** Presupuestos (HU-50). TODO(D): pick the category from a list instead of typing its name. */
export function useBudgetsPreview() {
  const budgets = useBudgets();
  const actions = useBudgetActions();
  const write = useLocalWrite();
  const items = useMemo<BudgetPreviewItem[]>(
    () =>
      (budgets ?? []).map((b) => ({
        id: b.budget.id,
        categoryName: b.category.name,
        period: b.budget.period,
        limit: b.limit,
        spent: b.spent,
      })),
    [budgets],
  );

  const addBudget = (input: Omit<BudgetPreviewItem, 'id' | 'spent'>): ActionResult =>
    attempt(() => {
      const category = write((ctx) => expenseCategoryNamed(ctx, input.categoryName));
      actions.set(category.id, input.period, input.limit);
    });

  return { items, addBudget, ready: budgets !== undefined };
}

/** Recurrentes (HU-54). TODO(D): let the user pick category, pocket and start date. */
export function useRecurringPreview() {
  const rules = useRecurring();
  const pending = useLocalQuery((ctx) => recurringRepo.pending(ctx), []);
  const actions = useRecurringActions();
  const write = useLocalWrite();

  const items = useMemo<RecurringPreviewItem[]>(
    () =>
      (rules ?? []).map((r) => ({
        id: r.id,
        title: r.label,
        type: r.type,
        amount: r.amount,
        cadence: r.frequency,
        nextDate: nextText(r.next, r.paused),
        mode: r.auto_confirm ? 'auto' : 'confirm',
        pendingConfirm: (pending ?? []).some((p) => p.recurring_rule_id === r.id),
      })),
    [rules, pending],
  );

  /** Confirms the oldest pending occurrence of that rule ("Sí, ya lo pagué"). */
  const confirmPending = (ruleId: string): ActionResult =>
    attempt(() => {
      const first = (pending ?? []).find((p) => p.recurring_rule_id === ruleId);
      if (first) write((ctx) => recurringRepo.confirm(ctx, first.id));
    });

  /** Starts today, with the category and pocket used last for that kind. */
  const addRecurring = (input: Omit<RecurringPreviewItem, 'id'>): ActionResult =>
    attempt(() => {
      const { categoryId, pocketId } = write((ctx) => quickAddDefaults(ctx, input.type).last);
      if (!categoryId || !pocketId) throw new RepoError('INVALID_REFERENCE', 'Primero crea una categoría y un bolsillo');
      const today = new Date();
      actions.create({
        label: input.title,
        type: input.type,
        amount: input.amount,
        category_id: categoryId,
        pocket_id: pocketId,
        frequency: input.cadence,
        anchor_date: `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`,
        auto_confirm: input.mode === 'auto',
      });
    });

  return { items, confirmPending, addRecurring, ready: rules !== undefined };
}

/**
 * Redondeo (HU-53). Without a chosen goal it uses the first active one; with no goals it
 * stays off. TODO(D): let the user pick the goal (`setGoal`).
 */
export function useRoundupPreview() {
  const prefs = useSmartPrefs();
  const firstGoalId = useLocalQuery((ctx) => goalsRepo.list(ctx)[0]?.id ?? null, []);
  const goalName = useLocalQuery(
    (ctx) => (prefs.roundup?.goalId ? (goalsRepo.get(ctx, prefs.roundup.goalId)?.name ?? null) : null),
    [prefs.roundup?.goalId],
  );
  const current = prefs.roundup ?? { mode: 'off' as const, step: 1000 as const, goalId: null };
  const goalId = current.goalId ?? firstGoalId ?? null;

  return {
    mode: current.mode as RoundupMode,
    step: current.step,
    goalName,
    hasGoal: goalId !== null,
    setMode: (mode: RoundupMode) => attempt(() => prefs.setRoundup({ ...current, mode, goalId })),
    setStep: (step: 500 | 1000 | 5000) => attempt(() => prefs.setRoundup({ ...current, step, goalId })),
    setGoal: (id: string) => attempt(() => prefs.setRoundup({ ...current, goalId: id })),
  };
}
