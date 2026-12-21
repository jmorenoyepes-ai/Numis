import { MAX_AMOUNT, type Category, type Goal, type Pocket, type Transaction } from '@numis/shared';
import { describe, expect, it } from 'vitest';
import { answerQuestion, type AssistantData } from './assistantAnswer';

const USER = '01940000-0000-7000-8000-000000000001';
const NOW = new Date('2026-12-17T17:00:00.000Z'); // jueves 17-dic-2026, 12 m. en Bogotá
const STAMP = '2026-12-01T12:00:00.000Z';
const id = (n: number) => `01940000-0000-7000-8000-${n.toString().padStart(12, '0')}`;

const pocket = (n: number, patch: Partial<Pocket> = {}): Pocket => ({
  id: id(n),
  user_id: USER,
  name: `Bolsillo ${n}`,
  kind: 'cash',
  icon: 'Wallet',
  color: '#B5562F',
  initial_balance: 0,
  include_in_total: true,
  sort_order: n,
  archived_at: null,
  bank_name: null,
  account_mask: null,
  linked_at: null,
  created_at: STAMP,
  updated_at: STAMP,
  deleted_at: null,
  server_version: 1,
  ...patch,
});

const category = (n: number, name: string, kind: Category['kind'] = 'expense'): Category => ({
  id: id(n),
  user_id: USER,
  name,
  kind,
  icon: 'Tag',
  color: '#5B6B3A',
  sort_order: n,
  archived_at: null,
  created_at: STAMP,
  updated_at: STAMP,
  deleted_at: null,
  server_version: 1,
});

const goal = (n: number, patch: Partial<Goal> = {}): Goal => ({
  id: id(n),
  user_id: USER,
  name: `Meta ${n}`,
  purpose: null,
  target_amount: 600_000,
  deadline: null,
  icon: 'Target',
  color: '#B7791F',
  archived_at: null,
  created_at: STAMP,
  updated_at: STAMP,
  deleted_at: null,
  server_version: 1,
  ...patch,
});

let txSeq = 1000;
const tx = (patch: Partial<Transaction> & Pick<Transaction, 'type' | 'amount'>): Transaction => ({
  id: id(txSeq++),
  user_id: USER,
  pocket_id: id(1),
  to_pocket_id: null,
  category_id: null,
  goal_id: null,
  note: null,
  occurred_at: '2026-12-17T15:00:00.000Z',
  source: 'manual',
  recurring_rule_id: null,
  created_at: STAMP,
  updated_at: STAMP,
  deleted_at: null,
  server_version: 1,
  ...patch,
});

const FOOD = category(10, 'Comida');
const SALARY = category(11, 'Salario', 'income');

const base = (patch: Partial<AssistantData> = {}): AssistantData => ({
  pockets: [pocket(1, { name: 'Nequi', initial_balance: 500_000 })],
  categories: [FOOD, SALARY],
  goals: [],
  transactions: [],
  ...patch,
});

describe('answerQuestion (web)', () => {
  it('suma los gastos del mes por categoría', () => {
    const data = base({
      transactions: [
        tx({ type: 'expense', amount: 12_000, category_id: FOOD.id }),
        tx({ type: 'expense', amount: 8_000, category_id: FOOD.id }),
      ],
    });
    const a = answerQuestion(data, '¿Cuánto gasté este mes?', NOW);
    expect(a.intent).toBe('spent');
    expect(a.text).toContain('$ 20.000');
    expect(a.text).toContain('2 gastos');
    expect(a.text).toContain('Comida');
  });

  it('ignora movimientos borrados', () => {
    const data = base({
      transactions: [tx({ type: 'expense', amount: 9_000, deleted_at: STAMP })],
    });
    expect(answerQuestion(data, '¿Cuánto gasté este mes?', NOW).text).toContain(
      'no has registrado gastos',
    );
  });

  it('no muestra cifras con el ojito cerrado (RF-SET-04)', () => {
    const data = base({ transactions: [tx({ type: 'expense', amount: 12_000 })] });
    const a = answerQuestion(data, '¿Cuánta plata tengo?', NOW, { hideAmounts: true });
    expect(a.text).toContain('$ ••••');
    expect(a.text).not.toMatch(/\d{3}\.\d{3}/);
  });

  it('el saldo total no cuenta bolsillos fuera del total ni archivados', () => {
    const data = base({
      pockets: [
        pocket(1, { name: 'Nequi', initial_balance: 100_000 }),
        pocket(2, { name: 'Ahorro', initial_balance: 50_000, include_in_total: false }),
        pocket(3, { name: 'Viejo', initial_balance: 70_000, archived_at: STAMP }),
      ],
    });
    const a = answerQuestion(data, '¿Cuánta plata tengo?', NOW);
    expect(a.text).toContain('Tienes $ 100.000 en total');
    expect(a.text).toContain('Ahorro: $ 50.000 (no cuenta en el total)');
    expect(a.text).not.toContain('Viejo');
  });

  it('el gasto más grande dice la categoría y la nota', () => {
    const data = base({
      transactions: [
        tx({ type: 'expense', amount: 5_000, category_id: FOOD.id }),
        tx({ type: 'expense', amount: 90_000, category_id: FOOD.id, note: 'Mercado' }),
      ],
    });
    const a = answerQuestion(data, '¿Cuál fue mi gasto más grande?', NOW);
    expect(a.text).toContain('Comida');
    expect(a.text).toContain('Mercado');
    expect(a.text).toContain('90.000');
  });

  it('las metas muestran progreso y plan', () => {
    const g = goal(20, { name: 'Viaje', target_amount: 600_000, deadline: '2027-02-14' });
    const data = base({
      goals: [g],
      transactions: [tx({ type: 'goal_deposit', amount: 150_000, goal_id: g.id })],
    });
    const a = answerQuestion(data, '¿Cómo voy con mis metas?', NOW);
    expect(a.text).toContain('Viaje: $ 150.000 de $ 600.000 (25 %)');
    expect(a.text).toContain('a la semana');
  });

  it('sin metas lo dice en vez de quedar en blanco', () => {
    expect(answerQuestion(base(), '¿Cómo voy con mis metas?', NOW).text).toContain(
      'Todavía no tienes metas',
    );
  });

  it('presupuestos: explica que están en el celular', () => {
    const a = answerQuestion(base(), '¿Cómo van mis presupuestos?', NOW);
    expect(a.intent).toBe('budgets');
    expect(a.text).toContain('celular');
  });

  it('disponible hoy usa el saldo y lo gastado hoy', () => {
    const data = base({ transactions: [tx({ type: 'expense', amount: 10_000 })] });
    const a = answerQuestion(data, '¿Cuánto puedo gastar hoy?', NOW);
    expect(a.intent).toBe('available_today');
    expect(a.text).toMatch(/Hoy puedes gastar|te pasaste/);
  });

  it('gastos hormiga con el umbral del perfil', () => {
    const data = base({
      prefs: { ant_threshold: 5_000 },
      transactions: [
        tx({ type: 'expense', amount: 3_000 }),
        tx({ type: 'expense', amount: 4_000 }),
        tx({ type: 'expense', amount: 20_000 }),
      ],
    });
    const a = answerQuestion(data, '¿Cuánto me gasté en hormiga?', NOW);
    expect(a.text).toContain('2 gastos hormiga por $ 7.000');
  });

  it('pregunta rara: ayuda y sugerencias', () => {
    const a = answerQuestion(base(), 'xyz qwerty', NOW);
    expect(a.intent).toBe('unknown');
    expect(a.suggestions.length).toBeGreaterThan(0);
  });

  describe('datos extremos (break-ui)', () => {
    const LONG = 'Supermercado de la esquina del barrio XX'; // 40, el máximo

    it('montos enormes no se rompen ni pierden precisión', () => {
      const data = base({
        pockets: [
          pocket(1, { name: LONG, initial_balance: MAX_AMOUNT }),
          pocket(2, { name: 'Otro', initial_balance: MAX_AMOUNT }),
        ],
        transactions: [tx({ type: 'expense', amount: MAX_AMOUNT, pocket_id: id(2) })],
      });
      const balance = answerQuestion(data, '¿Cuánta plata tengo?', NOW).text;
      expect(balance).toContain('$ 999.999.999.999 en total');
      expect(balance).toContain(LONG);
      expect(answerQuestion(data, '¿Cuánto gasté este mes?', NOW).text).toContain(
        '$ 999.999.999.999',
      );
    });

    it('listas vacías: sin bolsillos, movimientos ni metas', () => {
      const empty: AssistantData = { pockets: [], categories: [], goals: [], transactions: [] };
      for (const q of [
        '¿Cuánto gasté este mes?',
        '¿Cuánta plata tengo?',
        '¿Cuál fue mi gasto más grande?',
        '¿Gasté más que el mes pasado?',
        '¿Cuánto puedo gastar hoy?',
        '¿Cuánto me gasté en hormiga?',
        '¿Cómo voy con mis metas?',
      ]) {
        const a = answerQuestion(empty, q, NOW);
        expect(a.text.length).toBeGreaterThan(10);
        expect(a.text).not.toContain('NaN');
        expect(a.text).not.toContain('undefined');
      }
    });

    it('miles de movimientos responden rápido', () => {
      const many = Array.from({ length: 5_000 }, (_, i) =>
        tx({ type: 'expense', amount: 1_000 + i, category_id: FOOD.id }),
      );
      const started = performance.now();
      answerQuestion(base({ transactions: many }), '¿Cuánto gasté este mes?', NOW);
      expect(performance.now() - started).toBeLessThan(2000);
    });
  });
});
