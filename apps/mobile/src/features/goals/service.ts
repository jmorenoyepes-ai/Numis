import {
  formatCOP,
  goalProgress,
  goalRemaining,
  goalStatus,
  savingsPlan,
  savingsScenarios,
  type GoalState,
  type GoalStatus,
  type SavingsPlan,
  type SavingsScenario,
} from '@numis/shared';
import { goalsRepo, transactionsRepo, type GoalMoneyInput, type GoalRow, type RepoContext, type TransactionRow } from '@/repos';

/** A goal with everything its card and detail show, computed on every read (CLAUDE.md, regla 6). */
export interface GoalView extends GoalRow {
  saved: number;
  remaining: number;
  /** 0 to 1, for the progress bar. */
  progress: number;
  status: GoalStatus;
  /** With deadline and still on time: how much to save per day, week and month (HU-32). */
  plan: SavingsPlan | null;
  /** Without deadline: "Si ahorras $ 5.000 al día, llegas el 3 de marzo" (RF-GOAL-04). */
  scenarios: SavingsScenario[];
}

export interface GoalsOverview {
  goals: GoalView[];
  /** Money kept in the user's goals (not archived). */
  totalSaved: number;
}

const state = (goal: GoalRow, saved: number): GoalState => ({
  targetAmount: goal.target_amount,
  saved,
  deadline: goal.deadline,
  archivedAt: goal.archived_at,
});

export function goalView(goal: GoalRow, saved: number, today: Date): GoalView {
  const s = state(goal, saved);
  const status = goalStatus(s, today);
  return {
    ...goal,
    saved,
    remaining: goalRemaining(s),
    progress: goalProgress(s),
    status,
    plan: status === 'active' ? savingsPlan(s, today) : null,
    scenarios: status === 'active' && goal.deadline === null ? savingsScenarios(s, today) : [],
  };
}

/** Order of the goals list: what needs attention first (expired), then active, reached and archived. */
const STATUS_ORDER: Record<GoalStatus, number> = { expired: 0, active: 1, completed: 2, archived: 3 };

/** The goals screen (HU-32..35). */
export function goalsOverview(ctx: RepoContext, today: Date, { includeArchived = false } = {}): GoalsOverview {
  const saved = goalsRepo.savedAll(ctx);
  const goals = goalsRepo
    .list(ctx, { includeArchived })
    .map((g) => goalView(g, saved.get(g.id) ?? 0, today))
    .sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status]);
  const totalSaved = goals.filter((g) => g.status !== 'archived').reduce((sum, g) => sum + g.saved, 0);
  return { goals, totalSaved };
}

/** One goal with its deposits and withdrawals, newest first. Null if it doesn't exist. */
export function goalDetail(ctx: RepoContext, id: string, today: Date): (GoalView & { movements: TransactionRow[] }) | null {
  const goal = goalsRepo.get(ctx, id);
  if (!goal) return null;
  return {
    ...goalView(goal, goalsRepo.saved(ctx, id), today),
    movements: transactionsRepo.list(ctx, { goalId: id, limit: 200 }),
  };
}

/** Deposit with the toast text; `completed` means "show the celebration" (HU-35). */
export function depositToGoal(ctx: RepoContext, input: GoalMoneyInput) {
  const goal = goalsRepo.get(ctx, input.goalId);
  const result = goalsRepo.deposit(ctx, input);
  const message = result.completed
    ? `¡Lo lograste! Completaste ${goal?.name ?? 'tu meta'}`
    : `Listo: ${formatCOP(input.amount)} a ${goal?.name ?? 'tu meta'}`;
  return { ...result, message };
}

/** Withdrawal with the toast text. */
export function withdrawFromGoal(ctx: RepoContext, input: GoalMoneyInput) {
  const goal = goalsRepo.get(ctx, input.goalId);
  const transaction = goalsRepo.withdraw(ctx, input);
  return { transaction, message: `Listo: sacaste ${formatCOP(input.amount)} de ${goal?.name ?? 'tu meta'}` };
}
