import {
  buildReport,
  comparePeriods,
  formatCOP,
  goalProgress,
  goalStatus,
  parseCalendarDate,
  pocketBalances,
  savedByGoal,
  savingsPlan,
  totalBalance,
  type Category,
  type Goal,
  type Period,
  type Pocket,
  type Transaction,
} from '@numis/shared';

/*
 * The answers of the Numis MCP server (HU-81, docs/15 › B1). Pure functions over the data of
 * GET /api/v1/mcp/data, with the same calculations as the app (shared/calc). They return plain
 * objects in Spanish, with amounts as whole pesos and also formatted ("$ 20.000"), so Claude
 * can read them and quote them without doing math.
 */

export interface NumisData {
  pockets: Pocket[];
  categories: Category[];
  goals: Goal[];
  transactions: Transaction[];
}

const TYPE_LABEL: Record<Transaction['type'], string> = {
  expense: 'gasto',
  income: 'ingreso',
  transfer: 'traslado',
  goal_deposit: 'aporte a meta',
  goal_withdrawal: 'retiro de meta',
};

const PERIOD_LABEL: Record<Period, string> = { day: 'día', week: 'semana', month: 'mes' };

const normalize = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');

/** "2026-12" → the 1st of that month; "2026-12-05" → that day; nothing → today. */
export function parseDateArg(value: string | undefined, now: Date): Date {
  if (!value) return now;
  if (/^\d{4}-\d{2}$/.test(value)) return parseCalendarDate(`${value}-01`);
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return parseCalendarDate(value);
  throw new Error('La fecha debe ser AAAA-MM o AAAA-MM-DD');
}

const live = <T extends { deleted_at: string | null }>(rows: readonly T[]) => rows.filter((r) => r.deleted_at === null);

/** Ingresos, gastos, promedio, top categorías y comparación con el periodo anterior. */
export function periodSummary(data: NumisData, period: Period, date: string | undefined, now: Date) {
  const at = parseDateArg(date, now);
  const movements = live(data.transactions);
  const report = buildReport(movements, { period, date: at, today: now });
  const comparison = comparePeriods(movements, { period, date: at, today: now });
  const categoryName = new Map(data.categories.map((c) => [c.id, c.name]));
  return {
    periodo: PERIOD_LABEL[period],
    desde: report.range.start.toISOString(),
    hasta: report.range.end.toISOString(),
    ingresos: report.income,
    gastos: report.expense,
    neto: report.net,
    texto: `Ingresos ${formatCOP(report.income)}, gastos ${formatCOP(report.expense)}, neto ${formatCOP(report.net)}.`,
    promedio_diario_gasto: report.dailyAverage.expense,
    movimientos: report.count,
    top_categorias: report.byCategory.slice(0, 5).map((s) => ({
      categoria: s.categoryId ? (categoryName.get(s.categoryId) ?? 'Categoría borrada') : 'Sin categoría',
      monto: s.amount,
      monto_texto: formatCOP(s.amount),
      porcentaje: s.percent,
    })),
    comparacion_periodo_anterior: {
      gastos_antes: comparison.previous.expense,
      cambio_gastos_pct: comparison.expenseChange,
      ingresos_antes: comparison.previous.income,
      cambio_ingresos_pct: comparison.incomeChange,
      parcial: comparison.partial,
    },
  };
}

export interface SearchArgs {
  texto?: string;
  categoria?: string;
  tipo?: 'gasto' | 'ingreso';
  desde?: string;
  hasta?: string;
  limite?: number;
}

/** Movimientos que coinciden, del más nuevo al más viejo. */
export function searchMovements(data: NumisData, args: SearchArgs, now: Date) {
  const categoryName = new Map(data.categories.map((c) => [c.id, c.name]));
  const pocketName = new Map(data.pockets.map((p) => [p.id, p.name]));
  const goalName = new Map(data.goals.map((g) => [g.id, g.name]));
  const text = args.texto ? normalize(args.texto) : null;
  const category = args.categoria ? normalize(args.categoria) : null;
  const from = args.desde ? parseDateArg(args.desde, now).getTime() : -Infinity;
  // "hasta" includes that whole day (or month).
  const to = args.hasta
    ? (() => {
        const end = parseDateArg(args.hasta, now);
        return /^\d{4}-\d{2}$/.test(args.hasta)
          ? new Date(end.getFullYear(), end.getMonth() + 1, 1).getTime()
          : new Date(end.getFullYear(), end.getMonth(), end.getDate() + 1).getTime();
      })()
    : Infinity;
  const type = args.tipo === 'gasto' ? 'expense' : args.tipo === 'ingreso' ? 'income' : null;
  const limit = Math.min(Math.max(args.limite ?? 20, 1), 100);

  const found = live(data.transactions)
    .filter((t) => {
      const at = new Date(t.occurred_at).getTime();
      if (at < from || at >= to) return false;
      if (type && t.type !== type) return false;
      const cat = t.category_id ? (categoryName.get(t.category_id) ?? '') : '';
      if (category && !normalize(cat).includes(category)) return false;
      if (text && !normalize(`${t.note ?? ''} ${cat}`).includes(text)) return false;
      return true;
    })
    .sort((a, b) => b.occurred_at.localeCompare(a.occurred_at));

  const total = found.reduce((sum, t) => sum + (t.type === 'income' ? t.amount : t.type === 'expense' ? -t.amount : 0), 0);
  return {
    encontrados: found.length,
    suma_neta: total,
    suma_neta_texto: formatCOP(total, total >= 0 ? 'plus' : 'minus'),
    movimientos: found.slice(0, limit).map((t) => ({
      fecha: t.occurred_at,
      tipo: TYPE_LABEL[t.type],
      monto: t.amount,
      monto_texto: formatCOP(t.amount, t.type === 'income' ? 'plus' : t.type === 'expense' ? 'minus' : undefined),
      categoria: t.category_id ? (categoryName.get(t.category_id) ?? null) : null,
      bolsillo: pocketName.get(t.pocket_id) ?? null,
      meta: t.goal_id ? (goalName.get(t.goal_id) ?? null) : null,
      nota: t.note,
    })),
  };
}

/** Progreso, estado y plan de ahorro de cada meta no archivada. */
export function goalsState(data: NumisData, now: Date) {
  const saved = savedByGoal(live(data.transactions));
  return {
    metas: live(data.goals)
      .filter((g) => g.archived_at === null)
      .map((g) => {
        const state = { targetAmount: g.target_amount, saved: saved.get(g.id) ?? 0, deadline: g.deadline, archivedAt: g.archived_at };
        const plan = savingsPlan(state, now);
        return {
          meta: g.name,
          objetivo: g.target_amount,
          ahorrado: state.saved,
          falta: Math.max(0, g.target_amount - state.saved),
          progreso_pct: Math.round(goalProgress(state) * 100),
          estado: { active: 'activa', completed: 'cumplida', expired: 'vencida', archived: 'archivada' }[goalStatus(state, now)],
          fecha_limite: g.deadline,
          plan: plan
            ? { por_dia: plan.daily, por_semana: plan.weekly, por_mes: plan.monthly, dias_restantes: plan.daysLeft }
            : null,
          texto: `${g.name}: ${formatCOP(state.saved)} de ${formatCOP(g.target_amount)}`,
        };
      }),
  };
}

/** Saldo de cada bolsillo activo y el total (solo los que cuentan en el total). */
export function balances(data: NumisData) {
  const pockets = live(data.pockets).filter((p) => p.archived_at === null);
  const byPocket = pocketBalances(pockets, live(data.transactions));
  const total = totalBalance(pockets, byPocket);
  return {
    total,
    total_texto: formatCOP(total),
    bolsillos: pockets.map((p) => ({
      bolsillo: p.name,
      saldo: byPocket.get(p.id) ?? 0,
      saldo_texto: formatCOP(byPocket.get(p.id) ?? 0),
      cuenta_en_total: p.include_in_total,
    })),
  };
}
