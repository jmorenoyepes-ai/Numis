import {
  antSummary,
  antThreshold,
  availableToday,
  buildReport,
  comparePeriods,
  formatCOP,
  goalProgress,
  goalRemaining,
  goalsCommitted,
  goalStatus,
  parseQuestion,
  periodRange,
  pocketBalances,
  savedByGoal,
  savingsPlan,
  SUGGESTED_QUESTIONS,
  totalBalance,
  type Category,
  type Goal,
  type Intent,
  type Period,
  type PeriodComparison,
  type Pocket,
  type Transaction,
} from '@numis/shared';

/*
 * "Pregúntale a Numis" en la web (HU-90, RF-ASK-01/02). Misma idea que el celular
 * (apps/mobile/src/features/assistant/service.ts): se entiende la pregunta con reglas
 * (shared › parseQuestion) y se responde con los mismos cálculos de shared/calc, sobre los
 * datos que ya trajo /web/data. No sale nada del navegador.
 *
 * La web no recibe presupuestos ni recurrentes (docs/07 › /web/data), así que esas preguntas
 * se responden con lo que hay y se dice con claridad qué falta.
 */

export interface AssistantData {
  transactions: readonly Transaction[];
  categories: readonly Category[];
  pockets: readonly Pocket[];
  goals: readonly Goal[];
  /** `profile.prefs`, para el umbral de gastos hormiga. */
  prefs?: Record<string, unknown> | null;
}

export interface AssistantAnswer {
  intent: Intent['kind'];
  text: string;
  /** Preguntas de seguimiento para los chips. */
  suggestions: string[];
}

export interface AnswerOptions {
  /** RF-SET-04: con "ocultar montos" no se muestra ninguna cifra. */
  hideAmounts?: boolean;
}

const MONTHS_SHORT = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
];
const shortDate = (iso: string) => {
  const d = new Date(iso.length === 10 ? `${iso}T12:00:00` : iso);
  return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()] ?? ''}`;
};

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

function comparisonText(period: Period, comparison: PeriodComparison): string | null {
  const change = comparison.expenseChange;
  if (change === null) return null;
  const against = comparison.partial ? SAME_STRETCH[period] : PREVIOUS[period];
  if (change === 0) return `Gastaste lo mismo que ${against}`;
  // break-ui: con un periodo anterior casi vacío salía "830619960 %"; desde 1.000 % se dice en palabras.
  if (change >= 1000) return `Gastaste más de 10 veces lo que gastaste ${against}`;
  return `Gastaste ${Math.abs(change)} % ${change > 0 ? 'más' : 'menos'} que ${against}`;
}

export const HELP = [
  'Te puedo responder con tus datos:',
  '• Cuánto gastaste o ganaste (hoy, ayer, esta semana, el mes pasado, en noviembre…), también por categoría.',
  '• En qué se te va la plata y tu gasto más grande.',
  '• Si gastaste más o menos que antes.',
  '• Cuánta plata tienes, en total o en un bolsillo.',
  '• Cómo vas con tus metas.',
  '• Cuánto puedes gastar hoy y tus gastos hormiga.',
].join('\n');

const upper = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export function answerQuestion(
  data: AssistantData,
  question: string,
  now: Date,
  options: AnswerOptions = {},
): AssistantAnswer {
  const money = (n: number, sign?: 'plus' | 'minus') =>
    options.hideAmounts ? '$ ••••' : formatCOP(n, sign);
  const live = data.transactions.filter((t) => t.deleted_at === null);
  const categoryName = new Map(data.categories.map((c) => [c.id, c.name]));
  const pockets = data.pockets.filter((p) => p.deleted_at === null);
  const activePockets = pockets.filter((p) => p.archived_at === null);
  const balances = pocketBalances(pockets, live);
  const saved = savedByGoal(live);
  const goals = data.goals
    .filter((g) => g.deleted_at === null)
    .map((g) => {
      const state = {
        targetAmount: g.target_amount,
        saved: saved.get(g.id) ?? 0,
        deadline: g.deadline,
        archivedAt: g.archived_at,
      };
      return {
        ...g,
        saved: state.saved,
        status: goalStatus(state, now),
        progress: goalProgress(state),
        remaining: goalRemaining(state),
        plan: savingsPlan(state, now),
      };
    });

  const intent = parseQuestion(
    question,
    {
      categories: data.categories.map((c) => ({ id: c.id, name: c.name, kind: c.kind })),
      pockets: activePockets.map((p) => ({ id: p.id, name: p.name })),
      goals: goals.map((g) => ({ id: g.id, name: g.name })),
    },
    now,
  );
  const reply = (text: string, suggestions: readonly string[] = []): AssistantAnswer => ({
    intent: intent.kind,
    text,
    suggestions: [...suggestions],
  });
  const movementsOf = (when: { period: Period; date: Date }, type: 'income' | 'expense') => {
    const { start, end } = periodRange(when.period, when.date);
    return live.filter((t) => {
      const at = new Date(t.occurred_at).getTime();
      return t.type === type && at >= start.getTime() && at < end.getTime();
    });
  };

  switch (intent.kind) {
    case 'spent': {
      const options = { period: intent.when.period, date: intent.when.date, today: now };
      const report = buildReport(live, options);
      const compared = comparisonText(intent.when.period, comparePeriods(live, options));
      if (intent.categoryId !== null) {
        const slice = report.byCategory.find((s) => s.categoryId === intent.categoryId);
        const name = categoryName.get(intent.categoryId) ?? 'esa categoría';
        if (!slice)
          return reply(`${upper(intent.when.label)} no tienes gastos en ${name}.`, [
            '¿En qué se me va la plata?',
          ]);
        return reply(
          `${upper(intent.when.label)} llevas ${money(slice.amount)} en ${name}: el ${slice.percent} % de lo que gastaste.`,
          [
            `¿Cuánto gasté en ${name.toLowerCase()} el mes pasado?`,
            '¿Gasté más que el mes pasado?',
          ],
        );
      }
      if (report.expense === 0)
        return reply(`${upper(intent.when.label)} no has registrado gastos. 🙌`, [
          '¿Cuánta plata tengo?',
        ]);
      const top = report.byCategory
        .slice(0, 3)
        .map(
          (s) =>
            `• ${s.categoryId ? (categoryName.get(s.categoryId) ?? 'Sin categoría') : 'Sin categoría'}: ${money(s.amount)} (${s.percent} %)`,
        );
      const lines = [
        `${upper(intent.when.label)} llevas ${money(report.expense)} en ${report.expenseCount} ${report.expenseCount === 1 ? 'gasto' : 'gastos'}.`,
        'Lo que más pesa:',
        ...top,
      ];
      if (compared) lines.push(`${compared}.`);
      return reply(lines.join('\n'), [
        '¿Cuál fue mi gasto más grande?',
        '¿Gasté más que el mes pasado?',
      ]);
    }
    case 'earned': {
      const incomes = movementsOf(intent.when, 'income').filter(
        (t) => intent.categoryId === null || t.category_id === intent.categoryId,
      );
      const total = incomes.reduce((sum, t) => sum + t.amount, 0);
      const what = intent.categoryId
        ? ` de ${categoryName.get(intent.categoryId) ?? 'esa categoría'}`
        : '';
      if (total === 0)
        return reply(`${upper(intent.when.label)} no tienes ingresos${what} registrados.`, [
          '¿Cuánto gasté este mes?',
        ]);
      return reply(
        `${upper(intent.when.label)} te entraron ${money(total, 'plus')}${what} en ${incomes.length} ${incomes.length === 1 ? 'ingreso' : 'ingresos'}.`,
        ['¿Cuánto gasté este mes?', '¿Cuánta plata tengo?'],
      );
    }
    case 'compare': {
      const comparison = comparePeriods(live, {
        period: intent.when.period,
        date: intent.when.date,
        today: now,
      });
      const text =
        comparisonText(intent.when.period, comparison) ??
        'No tengo con qué comparar: el periodo anterior no tiene gastos';
      return reply(
        `${text}.\n${upper(intent.when.label)}: ${money(comparison.current.expense)} · antes: ${money(comparison.previous.expense)}.`,
        ['¿En qué se me va la plata?'],
      );
    }
    case 'biggest': {
      const biggest = movementsOf(intent.when, 'expense').sort((a, b) => b.amount - a.amount)[0];
      if (!biggest) return reply(`${upper(intent.when.label)} no tienes gastos.`);
      const where = biggest.category_id
        ? (categoryName.get(biggest.category_id) ?? 'Sin categoría')
        : 'Sin categoría';
      const note = biggest.note ? ` (“${biggest.note}”)` : '';
      return reply(
        `Tu gasto más grande ${intent.when.label} fue ${money(biggest.amount, 'minus')} en ${where}${note}, el ${shortDate(biggest.occurred_at)}.`,
        ['¿En qué se me va la plata?'],
      );
    }
    case 'balance': {
      if (intent.pocketId !== null) {
        const pocket = activePockets.find((p) => p.id === intent.pocketId);
        if (pocket)
          return reply(`En ${pocket.name} tienes ${money(balances.get(pocket.id) ?? 0)}.`, [
            '¿Cuánta plata tengo?',
          ]);
      }
      if (activePockets.length === 0)
        return reply('Todavía no tienes bolsillos. Crea uno en la pestaña Metas y bolsillos.');
      const lines = [
        `Tienes ${money(totalBalance(pockets, balances))} en total.`,
        ...activePockets.map(
          (p) =>
            `• ${p.name}: ${money(balances.get(p.id) ?? 0)}${p.include_in_total ? '' : ' (no cuenta en el total)'}`,
        ),
      ];
      return reply(lines.join('\n'), ['¿Cuánto puedo gastar hoy?']);
    }
    case 'goals': {
      const shown = goals.filter(
        (g) => g.status !== 'archived' && (intent.goalId === null || g.id === intent.goalId),
      );
      if (shown.length === 0)
        return reply('Todavía no tienes metas. Crea una en la pestaña Metas.');
      const lines = shown.map((g) => {
        const base = `• ${g.name}: ${money(g.saved)} de ${money(g.target_amount)} (${Math.round(g.progress * 100)} %)`;
        if (g.status === 'completed') return `${base}. ¡Cumplida! 🎉`;
        if (g.status === 'expired') return `${base}. Se venció el ${shortDate(g.deadline ?? '')}.`;
        if (g.plan)
          return `${base}. Para llegar el ${shortDate(g.deadline ?? '')}, ahorra ${money(g.plan.weekly)} a la semana.`;
        return `${base}. Te faltan ${money(g.remaining)}.`;
      });
      return reply(lines.join('\n'), ['¿Cuánto puedo gastar hoy?']);
    }
    case 'budgets':
      return reply(
        'Tus presupuestos viven en la app del celular (Ajustes › Presupuestos), así que desde la web no los veo todavía. Mientras tanto te digo cuánto llevas gastado este mes.',
        ['¿Cuánto gasté este mes?', '¿En qué se me va la plata?'],
      );
    case 'available_today': {
      const today = periodRange('day', now);
      const spentToday = live
        .filter((t) => {
          const at = new Date(t.occurred_at).getTime();
          return t.type === 'expense' && at >= today.start.getTime() && at < today.end.getTime();
        })
        .reduce((sum, t) => sum + t.amount, 0);
      const committed = goalsCommitted(
        goals
          .filter((g) => g.status === 'active' && g.deadline !== null)
          .map((g) => ({ remaining: g.remaining, deadline: g.deadline ?? '' })),
        now,
      );
      const a = availableToday({
        totalBalance: totalBalance(pockets, balances),
        spentToday,
        committed,
        today: now,
      });
      const text =
        a.shortfall > 0
          ? `Tus metas del mes piden ${money(a.shortfall)} más de lo que tienes.`
          : a.overspent > 0
            ? `Hoy ya te pasaste ${money(a.overspent)} de lo que te tocaba por día.`
            : `Hoy puedes gastar ${money(a.available)}. Ya gastaste ${money(spentToday)} y te tocan ${money(a.dailyAllowance)} por día hasta fin de mes.`;
      return reply(`${text}\n(En la web no cuento los pagos recurrentes; el celular sí.)`, [
        '¿Cómo voy con mis metas?',
      ]);
    }
    case 'ant': {
      const threshold = antThreshold(data.prefs?.ant_threshold);
      const ant = antSummary(movementsOf({ period: 'week', date: now }, 'expense'), threshold);
      if (ant.count === 0)
        return reply(
          `Esta semana no tienes gastos hormiga (gastos menores a ${money(threshold)}). 🐜`,
        );
      return reply(
        `Esta semana llevas ${ant.count} ${ant.count === 1 ? 'gasto hormiga' : 'gastos hormiga'} por ${money(ant.total)}. Al año serían unos ${money(ant.yearly)}. 🐜`,
        ['¿Cuánto gasté en antojos este mes?'],
      );
    }
    case 'help':
      return reply(HELP, SUGGESTED_QUESTIONS.slice(0, 4));
    case 'unknown':
      return reply(
        `No entendí esa pregunta, pero aprendo con reglas, no con IA.\n\n${HELP}`,
        SUGGESTED_QUESTIONS.slice(0, 4),
      );
  }
}
