import { formatCOP, parseQuestion, periodRange, SUGGESTED_QUESTIONS, type Intent, type PeriodAsked } from '@numis/shared';
import { goalsOverview } from '@/features/goals/service';
import { reportFor } from '@/features/reports/service';
import { antWeek, availableTodayFor, budgetsOverview } from '@/features/smart/service';
import { pocketsWithBalance } from '@/features/transactions/service';
import { categoriesRepo, transactionsRepo, type RepoContext } from '@/repos';

/*
 * "Pregúntale a Numis" without AI (HU-90, RF-ASK-01/02). The question is understood by rules
 * (shared › parseQuestion) and answered with the same calculations as Reports, Goals and
 * "Disponible hoy", reading only SQLite: free, instant and offline. Nothing leaves the phone.
 */

export interface AssistantAnswer {
  intent: Intent['kind'];
  text: string;
  /** Follow-up questions for the chips. */
  suggestions: string[];
}

export interface AnswerOptions {
  /** RF-SET-04: with "ocultar montos" no amount is shown. */
  hideAmounts?: boolean;
}

const MONTHS_SHORT = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const shortDate = (iso: string) => {
  const d = new Date(iso.length === 10 ? `${iso}T12:00:00` : iso);
  return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()] ?? ''}`;
};

const HELP = [
  'Te puedo responder, sin internet y con tus datos:',
  '• Cuánto gastaste o ganaste (hoy, ayer, esta semana, el mes pasado, en noviembre…), también por categoría.',
  '• En qué se te va la plata y tu gasto más grande.',
  '• Si gastaste más o menos que antes.',
  '• Cuánta plata tienes, en total o en un bolsillo.',
  '• Cómo vas con tus metas y presupuestos.',
  '• Cuánto puedes gastar hoy y tus gastos hormiga.',
].join('\n');

const upper = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export function answerQuestion(ctx: RepoContext, question: string, now: Date, options: AnswerOptions = {}): AssistantAnswer {
  const money = (n: number, sign?: 'plus' | 'minus') => (options.hideAmounts ? '$ ••••' : formatCOP(n, sign));
  const categories = categoriesRepo.list(ctx, { includeArchived: true });
  const categoryName = new Map(categories.map((c) => [c.id, c.name]));
  const pockets = pocketsWithBalance(ctx);
  const goals = goalsOverview(ctx, now).goals;
  const intent = parseQuestion(
    question,
    {
      categories: categories.map((c) => ({ id: c.id, name: c.name, kind: c.kind })),
      pockets: pockets.map((p) => ({ id: p.id, name: p.name })),
      goals: goals.map((g) => ({ id: g.id, name: g.name })),
    },
    now,
  );
  const reply = (text: string, suggestions: readonly string[] = []): AssistantAnswer => ({
    intent: intent.kind,
    text,
    suggestions: [...suggestions],
  });
  const movementsOf = (when: PeriodAsked, type: 'income' | 'expense') => {
    const { start, end } = periodRange(when.period, when.date);
    return transactionsRepo
      .list(ctx, { from: start.toISOString(), to: end.toISOString(), types: [type], limit: 100_000 })
      .filter((t) => t.deleted_at === null);
  };

  switch (intent.kind) {
    case 'spent': {
      const report = reportFor(ctx, { period: intent.when.period, date: intent.when.date }, now);
      if (intent.categoryId !== null) {
        const slice = report.byCategory.find((s) => s.categoryId === intent.categoryId);
        const name = categoryName.get(intent.categoryId) ?? 'esa categoría';
        if (!slice) return reply(`${upper(intent.when.label)} no tienes gastos en ${name}.`, ['¿En qué se me va la plata?']);
        return reply(
          `${upper(intent.when.label)} llevas ${money(slice.amount)} en ${name}: el ${slice.percent} % de lo que gastaste.`,
          [`¿Cuánto gasté en ${name.toLowerCase()} el mes pasado?`, '¿Cómo van mis presupuestos?'],
        );
      }
      if (report.expense === 0) return reply(`${upper(intent.when.label)} no has registrado gastos. 🙌`, ['¿Cuánta plata tengo?']);
      const top = report.byCategory
        .slice(0, 3)
        .map((s) => `• ${s.category?.name ?? 'Sin categoría'}: ${money(s.amount)} (${s.percent} %)`);
      const lines = [
        `${upper(intent.when.label)} llevas ${money(report.expense)} en ${report.expenseCount} ${report.expenseCount === 1 ? 'gasto' : 'gastos'}.`,
        'Lo que más pesa:',
        ...top,
      ];
      if (report.comparisonText) lines.push(`${report.comparisonText}.`);
      return reply(lines.join('\n'), ['¿Cuál fue mi gasto más grande?', '¿Gasté más que el mes pasado?']);
    }
    case 'earned': {
      const incomes = movementsOf(intent.when, 'income').filter((t) => intent.categoryId === null || t.category_id === intent.categoryId);
      const total = incomes.reduce((sum, t) => sum + t.amount, 0);
      const what = intent.categoryId ? ` de ${categoryName.get(intent.categoryId) ?? 'esa categoría'}` : '';
      if (total === 0) return reply(`${upper(intent.when.label)} no tienes ingresos${what} registrados.`, ['¿Cuánto gasté este mes?']);
      return reply(
        `${upper(intent.when.label)} te entraron ${money(total, 'plus')}${what} en ${incomes.length} ${incomes.length === 1 ? 'ingreso' : 'ingresos'}.`,
        ['¿Cuánto gasté este mes?', '¿Cuánta plata tengo?'],
      );
    }
    case 'compare': {
      const report = reportFor(ctx, { period: intent.when.period, date: intent.when.date }, now);
      const text = report.comparisonText ?? 'No tengo con qué comparar: el periodo anterior no tiene gastos.';
      return reply(
        `${text}.\n${upper(intent.when.label)}: ${money(report.comparison.current.expense)} · antes: ${money(report.comparison.previous.expense)}.`.replace('..', '.'),
        ['¿En qué se me va la plata?'],
      );
    }
    case 'biggest': {
      const biggest = movementsOf(intent.when, 'expense').sort((a, b) => b.amount - a.amount)[0];
      if (!biggest) return reply(`${upper(intent.when.label)} no tienes gastos.`);
      const where = biggest.category_id ? (categoryName.get(biggest.category_id) ?? 'Sin categoría') : 'Sin categoría';
      const note = biggest.note ? ` (“${biggest.note}”)` : '';
      return reply(
        `Tu gasto más grande ${intent.when.label} fue ${money(biggest.amount, 'minus')} en ${where}${note}, el ${shortDate(biggest.occurred_at)}.`,
        ['¿En qué se me va la plata?'],
      );
    }
    case 'balance': {
      if (intent.pocketId !== null) {
        const pocket = pockets.find((p) => p.id === intent.pocketId);
        if (pocket) return reply(`En ${pocket.name} tienes ${money(pocket.balance)}.`, ['¿Cuánta plata tengo?']);
      }
      const counted = pockets.filter((p) => p.include_in_total);
      const total = counted.reduce((sum, p) => sum + p.balance, 0);
      const lines = [`Tienes ${money(total)} en total.`, ...pockets.map((p) => `• ${p.name}: ${money(p.balance)}${p.include_in_total ? '' : ' (no cuenta en el total)'}`)];
      return reply(lines.join('\n'), ['¿Cuánto puedo gastar hoy?']);
    }
    case 'goals': {
      const shown = goals.filter((g) => g.status !== 'archived' && (intent.goalId === null || g.id === intent.goalId));
      if (shown.length === 0) return reply('Todavía no tienes metas. Crea una en la pestaña Metas.');
      const lines = shown.map((g) => {
        const base = `• ${g.name}: ${money(g.saved)} de ${money(g.target_amount)} (${Math.round(g.progress * 100)} %)`;
        if (g.status === 'completed') return `${base}. ¡Cumplida! 🎉`;
        if (g.status === 'expired') return `${base}. Se venció el ${shortDate(g.deadline ?? '')}.`;
        if (g.plan) return `${base}. Para llegar el ${shortDate(g.deadline ?? '')}, ahorra ${money(g.plan.weekly)} a la semana.`;
        return `${base}. Te faltan ${money(g.remaining)}.`;
      });
      return reply(lines.join('\n'), ['¿Cuánto puedo gastar hoy?']);
    }
    case 'budgets': {
      const budgets = budgetsOverview(ctx, now);
      if (budgets.length === 0) return reply('No tienes presupuestos. Puedes crearlos en Ajustes › Presupuestos.');
      const lines = budgets.map((b) =>
        b.overBy > 0
          ? `• ${b.category.name}: te pasaste ${money(b.overBy)} (${b.percent} %).`
          : `• ${b.category.name}: llevas ${money(b.spent)} de ${money(b.limit)} (${b.percent} %), te quedan ${money(b.remaining)}.`,
      );
      return reply(lines.join('\n'), ['¿Cuánto gasté este mes?']);
    }
    case 'available_today': {
      const a = availableTodayFor(ctx, now);
      const text =
        a.shortfall > 0
          ? `Tus metas y pagos del mes piden ${money(a.shortfall)} más de lo que tienes.`
          : a.overspent > 0
            ? `Hoy ya te pasaste ${money(a.overspent)} de lo que te tocaba por día.`
            : `Hoy puedes gastar ${money(a.available)}. Ya gastaste ${money(a.spentToday)} y te tocan ${money(a.dailyAllowance)} por día hasta fin de mes.`;
      return reply(text, ['¿Cómo voy con mis metas?']);
    }
    case 'ant': {
      const ant = antWeek(ctx, now);
      if (ant.count === 0) return reply(`Esta semana no tienes gastos hormiga (gastos menores a ${money(ant.threshold)}). 🐜`);
      return reply(
        `Esta semana llevas ${ant.count} gastos hormiga por ${money(ant.total)}. Al año serían unos ${money(ant.yearly)}. 🐜`,
        ['¿Cuánto gasté en antojos este mes?'],
      );
    }
    case 'help':
      return reply(HELP, SUGGESTED_QUESTIONS.slice(0, 4));
    case 'unknown':
      return reply(`No entendí esa pregunta, pero aprendo con reglas, no con IA.\n\n${HELP}`, SUGGESTED_QUESTIONS.slice(0, 4));
  }
}
