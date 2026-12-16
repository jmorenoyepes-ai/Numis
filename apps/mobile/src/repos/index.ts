// The only door to the local database for screens and hooks (CLAUDE.md, regla 2).
export { RepoError, type RepoContext, type RepoErrorCode } from './base';
export { categoriesRepo, type CategoryRow, type NewCategory } from './categories';
export { pocketsRepo, type NewPocket, type PocketRow } from './pockets';
export { transactionsRepo, type NewTransaction, type TransactionFilters, type TransactionPatch, type TransactionRow } from './transactions';
export { DEFAULT_POCKET, setupRepo, SUGGESTED_CATEGORIES, type SetupInput, type SuggestedCategory } from './setup';
export { goalsRepo, type GoalMoneyInput, type GoalPatch, type GoalRow, type NewGoal } from './goals';
export { quickTemplatesRepo, type NewQuickTemplate, type QuickTemplatePatch, type QuickTemplateRow } from './quickTemplates';
export { budgetsRepo, type BudgetInput, type BudgetRow } from './budgets';
export {
  recurringRepo,
  scheduleOf,
  type NewRecurringRule,
  type PendingConfirmationRow,
  type RecurringRulePatch,
  type RecurringRuleRow,
} from './recurring';
