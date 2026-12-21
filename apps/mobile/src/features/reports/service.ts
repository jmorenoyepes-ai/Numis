import {
  buildReport,
  comparePeriods,
  reportLoadRange,
  type CategorySlice,
  type Period,
  type PeriodComparison,
  type Report,
} from '@numis/shared';
import { nowIsoUtc } from '@/lib/clock';
import { categoriesRepo, transactionsRepo, type CategoryRow, type RepoContext } from '@/repos';

/** A donut slice with what the legend shows. `category` null = "Sin categoría". */
export type CategorySliceView = CategorySlice & {
  category: Pick<CategoryRow, 'id' | 'name' | 'icon' | 'color'> | null;
};

export interface ReportView extends Omit<Report, 'byCategory'> {
  byCategory: CategorySliceView[];
  comparison: PeriodComparison;
  /** "Gastaste 12 % más que la semana pasada" (HU-31); null when there is nothing to compare. */
  comparisonText: string | null;
}

export interface ReportRequest {
  period: Period;
  /** Any moment of the period to show (move it with `shiftPeriod` for the swipe of HU-30). */
  date: Date;
  pocketId?: string;
}

const PREVIOUS: Record<Period, string> = {
  day: 'ayer',
  week: 'la semana pasada',
  month: 'el mes pasado',
};
const SAME_STRETCH: Record<Period, string> = {
  day: 'ayer',
  week: 'a esta altura de la semana pasada',
  month: 'a esta altura del mes pasado',
};

/** The sentence of RF-REP-05. A running period is compared with the same stretch of the previous one. */
export function comparisonText(period: Period, comparison: PeriodComparison): string | null {
  const change = comparison.expenseChange;
  if (change === null) return null;
  const against = comparison.partial ? SAME_STRETCH[period] : PREVIOUS[period];
  if (change === 0) return `Gastaste lo mismo que ${against}`;
  // break-ui: con un periodo anterior casi vacío salía "830619960 %"; desde 1.000 % se dice en palabras.
  if (change >= 1000) return `Gastaste más de 10 veces lo que gastaste ${against}`;
  return `Gastaste ${Math.abs(change)} % ${change > 0 ? 'más' : 'menos'} que ${against}`;
}

/** The report screen (HU-30, HU-31). Everything is read from SQLite: it works without internet. */
export function reportFor(ctx: RepoContext, request: ReportRequest, today: Date): ReportView {
  const load = reportLoadRange(request.period, request.date);
  const movements = transactionsRepo.forReport(ctx, nowIsoUtc(load.start), nowIsoUtc(load.end));
  const options = { ...request, today };
  const report = buildReport(movements, options);
  const comparison = comparePeriods(movements, options);

  const categories = new Map(
    categoriesRepo.list(ctx, { includeArchived: true }).map((c) => [c.id, c]),
  );
  const byCategory = report.byCategory.map((slice): CategorySliceView => {
    const c = slice.categoryId === null ? undefined : categories.get(slice.categoryId);
    return {
      ...slice,
      category: c ? { id: c.id, name: c.name, icon: c.icon, color: c.color } : null,
    };
  });

  return {
    ...report,
    byCategory,
    comparison,
    comparisonText: comparisonText(request.period, comparison),
  };
}
