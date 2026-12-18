import { describe, expect, it } from 'vitest';
import { parseQuestion, periodAsked, SUGGESTED_QUESTIONS, type QuestionContext } from './parseQuestion';

const context: QuestionContext = {
  categories: [
    { id: 'comida', name: 'Comida', kind: 'expense' },
    { id: 'transporte', name: 'Transporte', kind: 'expense' },
    { id: 'antojos', name: 'Antojos', kind: 'expense' },
    { id: 'salario', name: 'Salario', kind: 'income' },
  ],
  pockets: [
    { id: 'efectivo', name: 'Efectivo' },
    { id: 'nequi', name: 'Nequi' },
  ],
  goals: [{ id: 'viaje', name: 'Viaje a Cartagena' }],
};
// Martes 15 de diciembre de 2026, mediodía en Bogotá (vitest.config fija la zona).
const now = new Date(2026, 11, 15, 12);
const ask = (q: string) => parseQuestion(q, context, now);

describe('asistente sin IA: periodo (HU-90)', () => {
  it.each([
    ['¿cuánto gasté hoy?', 'day', 'hoy', 15],
    ['y ayer?', 'day', 'ayer', 14],
    ['esta semana', 'week', 'esta semana', 15],
    ['la semana pasada', 'week', 'la semana pasada', 8],
    ['el mes pasado', 'month', 'el mes pasado', 1],
    ['cuánto gasté', 'month', 'este mes', 15],
  ])('%s → %s', (q, period, label, day) => {
    const p = periodAsked(q, now);
    expect([p.period, p.label, p.date.getDate()]).toEqual([period, label, day]);
  });

  it('un mes por nombre; si todavía no llega, es el del año pasado', () => {
    expect(periodAsked('en noviembre', now)).toMatchObject({ period: 'month', label: 'noviembre' });
    expect(periodAsked('en noviembre', now).date.getMonth()).toBe(10);
    const marzo = periodAsked('y en marzo?', now).date;
    expect([marzo.getFullYear(), marzo.getMonth()]).toEqual([2026, 2]);
    expect(periodAsked('diciembre', now).label).toBe('este mes');
    expect(periodAsked('en diciembre', new Date(2027, 0, 10)).date.getFullYear()).toBe(2026);
  });
});

describe('asistente sin IA: qué preguntan (HU-90)', () => {
  it('gastos, con o sin categoría, aunque no diga "gasté"', () => {
    expect(ask('¿Cuánto gasté este mes?')).toMatchObject({ kind: 'spent', categoryId: null });
    expect(ask('¿cuánto se me fue en almuerzos la semana pasada?')).toMatchObject({ kind: 'spent', categoryId: 'comida', when: { label: 'la semana pasada' } });
    expect(ask('taxis este mes')).toMatchObject({ kind: 'spent', categoryId: 'transporte' });
    expect(ask('¿En qué se me va la plata?')).toMatchObject({ kind: 'spent', categoryId: null });
  });

  it('ingresos', () => {
    expect(ask('¿Cuánto gané el mes pasado?')).toMatchObject({ kind: 'earned', when: { label: 'el mes pasado' } });
    expect(ask('cuanto me entró de sueldo')).toMatchObject({ kind: 'earned', categoryId: 'salario' });
  });

  it('saldo total o de un bolsillo', () => {
    expect(ask('¿Cuánta plata tengo?')).toEqual({ kind: 'balance', pocketId: null });
    expect(ask('¿cuánto hay en Nequi?')).toEqual({ kind: 'balance', pocketId: 'nequi' });
    expect(ask('saldo de efectivo')).toEqual({ kind: 'balance', pocketId: 'efectivo' });
  });

  it('metas, presupuestos, disponible hoy, hormiga, el más grande, comparar y ayuda', () => {
    expect(ask('¿Cómo voy con mis metas?')).toEqual({ kind: 'goals', goalId: null });
    expect(ask('cuanto llevo ahorrado para el viaje a cartagena')).toEqual({ kind: 'goals', goalId: 'viaje' });
    expect(ask('¿cómo van mis presupuestos?')).toEqual({ kind: 'budgets' });
    expect(ask('¿Cuánto puedo gastar hoy?')).toEqual({ kind: 'available_today' });
    expect(ask('gastos hormiga')).toEqual({ kind: 'ant' });
    expect(ask('¿cuál fue mi gasto más grande esta semana?')).toMatchObject({ kind: 'biggest', when: { label: 'esta semana' } });
    expect(ask('¿Gasté más que el mes pasado?')).toMatchObject({ kind: 'compare' });
    expect(ask('¿qué puedes hacer?')).toEqual({ kind: 'help' });
  });

  it('lo que no entiende queda como unknown', () => {
    expect(ask('')).toEqual({ kind: 'unknown' });
    expect(ask('cuéntame un chiste')).toEqual({ kind: 'unknown' });
  });

  it('todas las sugerencias se entienden', () => {
    for (const q of SUGGESTED_QUESTIONS) expect(ask(q).kind, q).not.toBe('unknown');
  });
});
