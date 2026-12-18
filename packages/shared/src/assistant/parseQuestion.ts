import { shiftPeriod } from '../calc/reports';
import type { Period } from '../dates';
import { findCategory, normalizeSpoken, type SpokenCategory } from '../voice/parseSpoken';

/*
 * "Pregúntale a Numis" without AI (HU-90, RF-ASK-01/02). Turns a question in Colombian Spanish
 * into an intent; the app answers it with the same calculations as the reports. Pure and
 * offline: no language model, nothing leaves the phone. Rules, not magic: what it doesn't
 * recognize becomes `unknown` and the app shows suggestions.
 */

export interface PeriodAsked {
  period: Period;
  /** Any instant inside that period. */
  date: Date;
  /** "este mes", "la semana pasada", "noviembre", "hoy"… for the answer. */
  label: string;
}

export interface NamedThing {
  id: string;
  name: string;
}

export interface QuestionContext {
  categories: readonly SpokenCategory[];
  pockets: readonly NamedThing[];
  goals: readonly NamedThing[];
}

export type Intent =
  | { kind: 'spent'; when: PeriodAsked; categoryId: string | null }
  | { kind: 'earned'; when: PeriodAsked; categoryId: string | null }
  | { kind: 'compare'; when: PeriodAsked }
  | { kind: 'biggest'; when: PeriodAsked }
  | { kind: 'balance'; pocketId: string | null }
  | { kind: 'goals'; goalId: string | null }
  | { kind: 'budgets' }
  | { kind: 'available_today' }
  | { kind: 'ant' }
  | { kind: 'help' }
  | { kind: 'unknown' };

/** Ready-made questions for the chips (and the "no entendí" answer). */
export const SUGGESTED_QUESTIONS = [
  '¿Cuánto gasté este mes?',
  '¿En qué se me va la plata?',
  '¿Cuánto puedo gastar hoy?',
  '¿Cómo voy con mis metas?',
  '¿Cuánta plata tengo?',
  '¿Gasté más que el mes pasado?',
  '¿Cuánto gasté en comida esta semana?',
  '¿Cuánto me gasté en hormiga?',
] as const;

const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

const has = (text: string, ...parts: string[]) => parts.some((p) => text.includes(p));
const hasWord = (text: string, ...words: string[]) => words.some((w) => new RegExp(`(^| )${w}( |$)`).test(text));

/** The period the question talks about; "este mes" when it doesn't say. */
export function periodAsked(text: string, now: Date): PeriodAsked {
  const t = normalizeSpoken(text);
  if (hasWord(t, 'anteayer', 'antier')) return { period: 'day', date: shiftPeriod('day', now, -2), label: 'antier' };
  if (hasWord(t, 'ayer')) return { period: 'day', date: shiftPeriod('day', now, -1), label: 'ayer' };
  if (hasWord(t, 'hoy')) return { period: 'day', date: now, label: 'hoy' };
  if (has(t, 'semana pasada', 'semana anterior')) return { period: 'week', date: shiftPeriod('week', now, -1), label: 'la semana pasada' };
  if (hasWord(t, 'semana')) return { period: 'week', date: now, label: 'esta semana' };
  if (has(t, 'mes pasado', 'mes anterior')) return { period: 'month', date: shiftPeriod('month', now, -1), label: 'el mes pasado' };
  const month = MONTHS.findIndex((m) => hasWord(t, m));
  if (month >= 0) {
    // A month that hasn't come yet this year is last year's ("en diciembre", asked in enero).
    const back = (now.getMonth() - month + 12) % 12;
    const date = new Date(now.getFullYear(), now.getMonth() - back, 1, 12);
    return { period: 'month', date, label: back === 0 ? 'este mes' : MONTHS[month] ?? '' };
  }
  return { period: 'month', date: now, label: 'este mes' };
}

function findNamed(text: string, things: readonly NamedThing[]): string | null {
  const t = ` ${normalizeSpoken(text)} `;
  // Longest name first: "Nequi ahorro" before "Nequi".
  const sorted = [...things].sort((a, b) => b.name.length - a.name.length);
  return sorted.find((x) => normalizeSpoken(x.name).length > 1 && t.includes(` ${normalizeSpoken(x.name)} `))?.id ?? null;
}

/** "¿Cuánto gasté en comida esta semana?" → `{ kind: 'spent', when: esta semana, categoryId: comida }`. */
export function parseQuestion(text: string, context: QuestionContext, now: Date): Intent {
  const t = normalizeSpoken(text).replace(/[.,;:]/g, ' ');
  if (t.length === 0) return { kind: 'unknown' };
  const when = () => periodAsked(text, now);

  if (has(t, 'ayuda', 'que puedes', 'que sabes', 'que te puedo')) return { kind: 'help' };
  if (has(t, 'hormiga')) return { kind: 'ant' };
  if (has(t, 'disponible', 'puedo gastar', 'me queda para gastar', 'puedo gastarme')) return { kind: 'available_today' };
  if (has(t, 'presupuesto')) return { kind: 'budgets' };
  if (has(t, 'meta', 'ahorrad', 'ahorrando', 'objetivo')) {
    return { kind: 'goals', goalId: findNamed(text, context.goals) };
  }
  if (has(t, 'mas grande', 'mas caro', 'mayor gasto', 'gasto mas alto', 'lo mas que')) return { kind: 'biggest', when: when() };
  if (has(t, 'compar', 'mas que', 'menos que', 'vs ', 'versus', 'que antes')) return { kind: 'compare', when: when() };

  const pocketId = findNamed(text, context.pockets);
  if (has(t, 'saldo', 'cuanto tengo', 'cuanta plata tengo', 'cuanto dinero tengo', 'plata tengo', 'dinero tengo', 'cuanto hay') || (pocketId && hasWord(t, 'tengo', 'hay', 'queda'))) {
    return { kind: 'balance', pocketId };
  }

  const income = has(t, 'gane', 'ganado', 'ingres', 'recibi', 'me pagaron', 'me entro', 'entraron', 'me consignaron', 'cobre', 'sueldo', 'salario');
  const expense = has(t, 'gast', 'pague', 'se me fue', 'se me va', 'en que', 'compre', 'me cost');
  if (income && !expense) return { kind: 'earned', when: when(), categoryId: findCategory(text, 'income', context.categories) };
  const categoryId = findCategory(text, 'expense', context.categories);
  if (expense || categoryId !== null) return { kind: 'spent', when: when(), categoryId };
  return { kind: 'unknown' };
}
