import { newId, type Category, type Goal, type Pocket, type Transaction } from '@numis/shared';
import { describe, expect, it } from 'vitest';
import { fetchNumisData } from './api';
import { balances, goalsState, parseDateArg, periodSummary, searchMovements, type NumisData } from './tools';

const user = newId();
const stamp = '2026-11-01T12:00:00.000Z';
const base = { user_id: user, created_at: stamp, updated_at: stamp, deleted_at: null };

const pocket = (name: string, initial: number, includeInTotal = true): Pocket => ({
  ...base,
  id: newId(),
  name,
  kind: 'cash',
  icon: 'wallet',
  color: '#B5562F',
  initial_balance: initial,
  include_in_total: includeInTotal,
  sort_order: 0,
  archived_at: null,
});
const category = (name: string, kind: 'income' | 'expense'): Category => ({
  ...base,
  id: newId(),
  name,
  kind,
  icon: 'tag',
  color: '#5B6B3A',
  sort_order: 0,
  archived_at: null,
});

const efectivo = pocket('Efectivo', 50_000);
const nequi = pocket('Nequi', 0, false);
const comida = category('Comida', 'expense');
const antojos = category('Antojos', 'expense');
const salario = category('Salario', 'income');
const viaje: Goal = {
  ...base,
  id: newId(),
  name: 'Viaje a Cartagena',
  purpose: null,
  target_amount: 1_000_000,
  deadline: '2027-01-31',
  icon: 'plane',
  color: '#B5562F',
  archived_at: null,
};

let n = 0;
const tx = (row: Partial<Transaction> & Pick<Transaction, 'type' | 'amount' | 'occurred_at'>): Transaction => ({
  ...base,
  id: newId(),
  pocket_id: efectivo.id,
  to_pocket_id: null,
  category_id: null,
  goal_id: null,
  note: null,
  source: 'manual',
  recurring_rule_id: null,
  updated_at: `2026-12-0${(n += 1) % 9}T00:00:00.000Z`,
  ...row,
});

const data: NumisData = {
  pockets: [efectivo, nequi],
  categories: [comida, antojos, salario],
  goals: [viaje],
  transactions: [
    tx({ type: 'income', amount: 2_000_000, category_id: salario.id, occurred_at: '2026-12-01T14:00:00.000Z' }),
    tx({ type: 'expense', amount: 20_000, category_id: comida.id, note: 'Almuerzo', occurred_at: '2026-12-10T17:00:00.000Z' }),
    tx({ type: 'expense', amount: 5_000, category_id: antojos.id, note: 'Empanadas', occurred_at: '2026-12-12T21:00:00.000Z' }),
    tx({ type: 'expense', amount: 8_000, category_id: antojos.id, note: 'Helado', occurred_at: '2026-11-20T21:00:00.000Z' }),
    tx({ type: 'expense', amount: 99_000, category_id: comida.id, occurred_at: '2026-12-11T17:00:00.000Z', deleted_at: stamp }),
    tx({ type: 'goal_deposit', amount: 250_000, goal_id: viaje.id, occurred_at: '2026-12-02T14:00:00.000Z' }),
    tx({ type: 'transfer', amount: 30_000, to_pocket_id: nequi.id, occurred_at: '2026-12-03T14:00:00.000Z' }),
  ],
};

// Bogotá, 15 de diciembre de 2026 a mediodía (vitest.config fija TZ=America/Bogota).
const now = new Date('2026-12-15T17:00:00.000Z');

describe('resumen_periodo (HU-81)', () => {
  it('suma el mes sin traslados, metas ni borrados, y compara con noviembre', () => {
    const r = periodSummary(data, 'month', '2026-12', now);
    expect(r).toMatchObject({ periodo: 'mes', ingresos: 2_000_000, gastos: 25_000, neto: 1_975_000, movimientos: 3 });
    expect(r.texto).toBe('Ingresos $ 2.000.000, gastos $ 25.000, neto $ 1.975.000.');
    expect(r.top_categorias.map((c) => [c.categoria, c.monto, c.monto_texto])).toEqual([
      ['Comida', 20_000, '$ 20.000'],
      ['Antojos', 5_000, '$ 5.000'],
    ]);
    // Diciembre va hasta el 15: se compara con el 1–15 de noviembre, donde no hubo gastos.
    expect(r.comparacion_periodo_anterior).toMatchObject({ parcial: true, gastos_antes: 0, cambio_gastos_pct: null });
  });

  it('noviembre completo, con una fecha AAAA-MM', () => {
    expect(periodSummary(data, 'month', '2026-11', now)).toMatchObject({ gastos: 8_000, ingresos: 0 });
  });
});

describe('buscar_movimientos (HU-81)', () => {
  it('encuentra por categoría sin tildes ni mayúsculas, del más nuevo al más viejo', () => {
    const r = searchMovements(data, { categoria: 'ANTOJOS' }, now);
    expect(r.encontrados).toBe(2);
    expect(r.suma_neta_texto).toBe('−$ 13.000');
    expect(r.movimientos.map((m) => [m.nota, m.monto_texto, m.bolsillo])).toEqual([
      ['Empanadas', '−$ 5.000', 'Efectivo'],
      ['Helado', '−$ 8.000', 'Efectivo'],
    ]);
  });

  it('filtra por texto, tipo y fechas (hasta incluye todo ese día o mes)', () => {
    expect(searchMovements(data, { texto: 'almuerzo' }, now).encontrados).toBe(1);
    expect(searchMovements(data, { tipo: 'ingreso' }, now).movimientos[0]?.monto_texto).toBe('+$ 2.000.000');
    expect(searchMovements(data, { desde: '2026-12-12', hasta: '2026-12-12' }, now).encontrados).toBe(1);
    expect(searchMovements(data, { tipo: 'gasto', hasta: '2026-11' }, now).encontrados).toBe(1);
    expect(searchMovements(data, { limite: 1 }, now).movimientos).toHaveLength(1);
  });

  it('rechaza fechas que no entiende', () => {
    expect(() => parseDateArg('15/12/2026', now)).toThrow('AAAA-MM');
  });
});

describe('estado_metas y saldos (HU-81)', () => {
  it('progreso y plan de la meta', () => {
    const [meta] = goalsState(data, now).metas;
    expect(meta).toMatchObject({ meta: 'Viaje a Cartagena', ahorrado: 250_000, falta: 750_000, progreso_pct: 25, estado: 'activa' });
    expect(meta?.plan?.dias_restantes).toBe(48);
    expect(meta?.texto).toBe('Viaje a Cartagena: $ 250.000 de $ 1.000.000');
  });

  it('saldos calculados; Nequi no cuenta en el total', () => {
    const r = balances(data);
    // 50.000 + 2.000.000 − 20.000 − 5.000 − 8.000 − 250.000 (a la meta) − 30.000 (a Nequi)
    expect(r.bolsillos.map((p) => [p.bolsillo, p.saldo])).toEqual([
      ['Efectivo', 1_737_000],
      ['Nequi', 30_000],
    ]);
    expect(r.total_texto).toBe('$ 1.737.000');
  });
});

describe('API de Numis', () => {
  const answer = (status: number, body: unknown = {}) =>
    (async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;

  it('manda el token y devuelve las tablas', async () => {
    let auth = '';
    const fetcher = (async (_url: string, init?: RequestInit) => {
      auth = new Headers(init?.headers).get('authorization') ?? '';
      return new Response(JSON.stringify({ pockets: [efectivo] }));
    }) as unknown as typeof fetch;
    const d = await fetchNumisData('https://numis.test', 'nmx_abc', fetcher);
    expect(auth).toBe('Bearer nmx_abc');
    expect(d).toEqual({ pockets: [efectivo], categories: [], goals: [], transactions: [] });
  });

  it('explica en español cuando falla', async () => {
    await expect(fetchNumisData('https://numis.test', 't', answer(401))).rejects.toThrow('revocado');
    await expect(fetchNumisData('https://numis.test', 't', answer(429))).rejects.toThrow('Espera');
    await expect(fetchNumisData('https://numis.test', 't', answer(500))).rejects.toThrow('500');
    const offline = (async () => {
      throw new TypeError('fetch failed');
    }) as unknown as typeof fetch;
    await expect(fetchNumisData('https://numis.test', 't', offline)).rejects.toThrow('internet');
  });
});
