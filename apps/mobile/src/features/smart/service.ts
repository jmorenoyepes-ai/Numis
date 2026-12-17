import {
  antNoticeTimes,
  antSummary,
  antThreshold,
  availableToday,
  budgetRange,
  budgetStatus,
  crossedBudgetThreshold,
  dueOccurrences,
  formatCOP,
  goalsCommitted,
  nextOccurrence,
  periodRange,
  recurringOccurrenceId,
  roundupFor,
  roundupPrefs,
  upcomingExpensesThisMonth,
  type AntSummary,
  type AvailableToday,
  type BudgetStatus,
  type BudgetThreshold,
  type RoundupPrefs,
} from '@numis/shared';
import { goalsOverview } from '@/features/goals/service';
import { noticeEnabled, type PlannedNotice } from '@/features/notifications/notices';
import {
  budgetsRepo,
  categoriesRepo,
  goalsRepo,
  recurringRepo,
  scheduleOf,
  transactionsRepo,
  type BudgetRow,
  type CategoryRow,
  type RecurringRuleRow,
  type RepoContext,
  type TransactionRow,
} from '@/repos';
import { profilesRepo } from '@/repos/profiles';

/*
 * Inteligencia financiera (Fase 5 · HU-50..54). Formulas live in `@numis/shared`
 * (calc/smart, calc/recurring); this file reads SQLite and puts the pieces together.
 */

const prefsOf = (ctx: RepoContext) => profilesRepo.get(ctx.db, ctx.userId)?.prefs;

/** Expenses in [start, end), not deleted. */
function expensesBetween(ctx: RepoContext, start: Date, end: Date) {
  return transactionsRepo
    .forReport(ctx, start.toISOString(), end.toISOString())
    .filter((t) => t.type === 'expense' && t.deleted_at === null);
}

// ── Presupuestos (HU-50) ────────────────────────────────────────────────────

export interface BudgetView extends BudgetStatus {
  budget: BudgetRow;
  category: CategoryRow;
}

function spentInCategory(ctx: RepoContext, budget: BudgetRow, now: Date): number {
  const { start, end } = budgetRange(budget.period, now);
  return expensesBetween(ctx, start, end)
    .filter((t) => t.category_id === budget.category_id)
    .reduce((sum, t) => sum + t.amount, 0);
}

/** Every budget with its progress, the most used first (the closest to the limit on top). */
export function budgetsOverview(ctx: RepoContext, now: Date): BudgetView[] {
  return budgetsRepo
    .list(ctx)
    .flatMap((budget) => {
      const category = categoriesRepo.get(ctx, budget.category_id);
      if (!category || category.archived_at !== null) return [];
      return [
        { budget, category, ...budgetStatus(budget.amount, spentInCategory(ctx, budget, now)) },
      ];
    })
    .sort((a, b) => b.percent - a.percent);
}

const PERIOD_TEXT = { weekly: 'esta semana', monthly: 'este mes' } as const;

/** Notice when an expense makes a budget cross 80 % or 100 % (RF-NOTIF-02). Null if it didn't. */
export function budgetNoticeFor(
  ctx: RepoContext,
  tx: Pick<TransactionRow, 'type' | 'amount' | 'category_id'>,
  now: Date,
): PlannedNotice | null {
  if (tx.type !== 'expense' || tx.category_id === null || !noticeEnabled(prefsOf(ctx), 'budgets'))
    return null;
  const budget = budgetsRepo.forCategory(ctx, tx.category_id);
  const category = categoriesRepo.get(ctx, tx.category_id);
  if (!budget || !category) return null;
  const after = spentInCategory(ctx, budget, now);
  const threshold = crossedBudgetThreshold(budget.amount, after - tx.amount, after);
  if (threshold === null) return null;
  return {
    id: `${BUDGET_NOTICE_PREFIX}${budget.id}:${threshold}:${budgetRange(budget.period, now).start.getTime()}`,
    at: new Date(now.getTime() + 1_000),
    ...budgetNoticeText(category.name, budget, after, threshold),
    url: '/(app)/reportes',
  };
}

export const BUDGET_NOTICE_PREFIX = 'numis-budget:';

function budgetNoticeText(
  name: string,
  budget: BudgetRow,
  spent: number,
  threshold: BudgetThreshold,
) {
  const when = PERIOD_TEXT[budget.period];
  if (threshold === 100) {
    return {
      title: `Te pasaste del presupuesto de ${name}`,
      body: `Llevas ${formatCOP(spent)} de ${formatCOP(budget.amount)} ${when}.`,
    };
  }
  return {
    title: `Vas en el 80 % de ${name}`,
    body: `Te quedan ${formatCOP(Math.max(budget.amount - spent, 0))} ${when}.`,
  };
}

// ── Gastos hormiga (HU-51) ──────────────────────────────────────────────────

export interface AntWeek extends AntSummary {
  threshold: number;
  /** "Gastos hormiga: $ 38.000 esta semana. Al año serían ~$ 1.976.000 🐜". Null if there are none. */
  text: string | null;
}

export function antWeek(ctx: RepoContext, now: Date): AntWeek {
  const threshold = antThreshold(prefsOf(ctx)?.ant_threshold);
  const { start, end } = periodRange('week', now);
  const summary = antSummary(expensesBetween(ctx, start, end), threshold);
  return {
    ...summary,
    threshold,
    text:
      summary.count === 0
        ? null
        : `Gastos hormiga: ${formatCOP(summary.total)} esta semana. Al año serían ~${formatCOP(summary.yearly)} 🐜`,
  };
}

export const ANT_NOTICE_PREFIX = 'numis-ant:';

/** Sunday 7 p. m. summary (RF-NOTIF-04). The text is generic: the total changes until Sunday. */
export function planAntNotices(now: Date): PlannedNotice[] {
  return antNoticeTimes(now).map((at) => ({
    id: `${ANT_NOTICE_PREFIX}${at.getTime()}`,
    at,
    title: 'Tus gastos hormiga de la semana 🐜',
    body: 'Mira cuánto se te fue en gastos pequeños.',
    url: '/(app)/reportes',
  }));
}

// ── Disponible hoy (HU-52) ──────────────────────────────────────────────────

export interface AvailableTodayView extends AvailableToday {
  /** Expenses dated today ("Ya gastaste $ X hoy"). */
  spentToday: number;
  /** "Disponible hoy $ 23.400" or "Hoy ya te pasaste $ 5.000". */
  text: string;
}

export function availableTodayFor(ctx: RepoContext, now: Date): AvailableTodayView {
  const { total } = transactionsRepo.balances(ctx);
  const today = periodRange('day', now);
  const spentToday = expensesBetween(ctx, today.start, today.end).reduce(
    (sum, t) => sum + t.amount,
    0,
  );

  const recurring = upcomingExpensesThisMonth(
    recurringRepo
      .list(ctx)
      .map((r) => ({ ...scheduleOf(r), type: r.type, amount: r.amount, pausedAt: r.paused_at })),
    now,
  );
  const month = periodRange('month', now);
  const goals = goalsOverview(ctx, now).goals.filter((g) => g.plan !== null && g.deadline !== null);
  const contributed = (goalId: string) =>
    transactionsRepo
      .list(ctx, {
        goalId,
        from: month.start.toISOString(),
        to: month.end.toISOString(),
        limit: 10_000,
      })
      .reduce((sum, t) => sum + (t.type === 'goal_deposit' ? t.amount : -t.amount), 0);
  const committed =
    recurring +
    goalsCommitted(
      goals.map((g) => ({
        monthlyPlan: g.plan?.monthly ?? 0,
        contributedThisMonth: contributed(g.id),
      })),
    );

  const result = availableToday({ totalBalance: total, spentToday, committed, today: now });
  return {
    ...result,
    spentToday,
    text:
      result.overspent > 0
        ? `Hoy ya te pasaste ${formatCOP(result.overspent)}`
        : `Disponible hoy ${formatCOP(result.available)}`,
  };
}

// ── Redondeo a la meta (HU-53) ──────────────────────────────────────────────

export interface RoundupProposal {
  amount: number;
  goalId: string;
  goalName: string;
  pocketId: string;
  /** "¿Mandamos $ 700 a Viaje?" */
  text: string;
}

export function roundupSettings(ctx: RepoContext): RoundupPrefs {
  return roundupPrefs(prefsOf(ctx)?.roundup);
}

/**
 * After an expense: what to send to the goal. In `auto` mode it is sent right away and
 * `sent` comes back; in `ask` mode the proposal comes back for the toast. Nothing if the goal
 * is gone or archived, or the amount was already round.
 */
export function roundupAfterExpense(
  ctx: RepoContext,
  tx: Pick<TransactionRow, 'type' | 'amount' | 'pocket_id' | 'source'>,
): { proposal: RoundupProposal | null; sent: TransactionRow | null; sentText: string | null } {
  const none = { proposal: null, sent: null, sentText: null };
  if (tx.type !== 'expense' || tx.source === 'recurring') return none;
  const prefs = roundupSettings(ctx);
  const goal = prefs.goalId ? goalsRepo.get(ctx, prefs.goalId) : undefined;
  if (!goal || goal.archived_at !== null) return none;
  // Never more than the pocket has left nor more than the goal lacks (RF-GOAL-08).
  const amount = Math.min(
    roundupFor(tx.amount, prefs),
    goalsRepo.room(ctx, goal.id, tx.pocket_id).max,
  );
  if (amount <= 0) return none;

  const proposal = {
    amount,
    goalId: goal.id,
    goalName: goal.name,
    pocketId: tx.pocket_id,
    text: `¿Mandamos ${formatCOP(amount)} a ${goal.name}?`,
  };
  if (prefs.mode === 'auto') {
    return {
      proposal: null,
      sent: sendRoundup(ctx, proposal),
      sentText: `${formatCOP(amount)} a ${goal.name}`,
    };
  }
  return { proposal, sent: null, sentText: null };
}

export function sendRoundup(
  ctx: RepoContext,
  proposal: Pick<RoundupProposal, 'amount' | 'goalId' | 'pocketId'>,
): TransactionRow {
  return goalsRepo.deposit(ctx, {
    goalId: proposal.goalId,
    pocketId: proposal.pocketId,
    amount: proposal.amount,
    source: 'roundup',
  }).transaction;
}

// ── Recurrentes (HU-54) ─────────────────────────────────────────────────────

export interface RecurringRunResult {
  created: number;
  pending: number;
}

/**
 * Creates what is due of every active rule (RF-SMART-05). Run it when the app opens, comes
 * back to the front and after a sync. It is idempotent: occurrences that already exist —
 * deleted ones too — are skipped, so it never duplicates.
 */
export function runRecurring(ctx: RepoContext, now: Date): RecurringRunResult {
  const result = { created: 0, pending: 0 };
  for (const rule of recurringRepo.list(ctx)) {
    if (rule.paused_at !== null) continue;
    try {
      const existing = recurringRepo.existingOccurrenceIds(ctx, rule.id);
      for (const date of dueOccurrences(scheduleOf(rule), now)) {
        if (existing.has(occurrenceIdOf(rule, date))) continue;
        if (rule.auto_confirm) {
          recurringRepo.createOccurrence(ctx, rule, date);
          result.created++;
        } else {
          recurringRepo.addPending(ctx, rule, date);
          result.pending++;
        }
      }
    } catch {
      // A rule whose pocket or category was deleted can't create movements; the others go on.
    }
  }
  return result;
}

const occurrenceIdOf = (rule: RecurringRuleRow, date: string) =>
  recurringOccurrenceId(rule.id, date);

export interface RecurringView extends RecurringRuleRow {
  /** Next date it will be created, or null if it ended or is paused. */
  next: string | null;
  paused: boolean;
}

export function recurringList(ctx: RepoContext, now: Date): RecurringView[] {
  return recurringRepo.list(ctx).map((rule) => ({
    ...rule,
    paused: rule.paused_at !== null,
    next: rule.paused_at !== null ? null : nextOccurrence(scheduleOf(rule), now),
  }));
}

// ── After registering an expense ────────────────────────────────────────────

export interface AfterExpense {
  /** Budget crossed 80 % or 100 %: show it as a notification (RF-NOTIF-02). */
  budgetNotice: PlannedNotice | null;
  /** Mode `ask`: offer it in the toast ("¿Mandamos $ 700 a Viaje?"). */
  roundup: RoundupProposal | null;
  /** Mode `auto`: the deposit already made (undo it together with the expense). */
  roundupSent: TransactionRow | null;
  /** Mode `auto`: "$ 800 a Viaje", added to the toast so the user sees it happened. */
  roundupSentText: string | null;
}

/** What Fase 5 does right after an expense is saved (HU-50, HU-53). */
export function afterExpense(ctx: RepoContext, tx: TransactionRow, now: Date): AfterExpense {
  const { proposal, sent, sentText } = roundupAfterExpense(ctx, tx);
  return {
    budgetNotice: budgetNoticeFor(ctx, tx, now),
    roundup: proposal,
    roundupSent: sent,
    roundupSentText: sentText,
  };
}
