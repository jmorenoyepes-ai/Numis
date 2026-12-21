import { MAX_AMOUNT, type Transaction } from '@numis/shared';
import { describe, expect, it } from 'vitest';
import { dayLabel, groupMovementsByDay, parseAmountInput } from './panelData';

// Hora de Colombia, como los usuarios (UTC−5): así se ve el error del día UTC.
process.env.TZ = 'America/Bogota';

const NOW = new Date('2026-12-17T17:00:00.000Z'); // jueves 17-dic, 12 m. en Bogotá
const tx = (occurred_at: string, type: Transaction['type'], amount: number): Transaction => ({
  id: `01940000-0000-7000-8000-${Math.random().toString().slice(2, 14).padStart(12, '0')}`,
  user_id: '01940000-0000-7000-8000-000000000001',
  type,
  amount,
  pocket_id: '01940000-0000-7000-8000-000000000101',
  to_pocket_id: null,
  category_id: null,
  goal_id: null,
  note: null,
  occurred_at,
  source: 'manual',
  recurring_rule_id: null,
  created_at: occurred_at,
  updated_at: occurred_at,
  deleted_at: null,
  server_version: 1,
});

describe('dayLabel', () => {
  it('Hoy, Ayer y fecha corta', () => {
    expect(dayLabel('2026-12-17', NOW)).toBe('Hoy');
    expect(dayLabel('2026-12-16', NOW)).toBe('Ayer');
    expect(dayLabel('2026-12-15', NOW)).toBe('mar 15 dic');
  });

  it('pone el año si no es el actual', () => {
    expect(dayLabel('2025-01-03', NOW)).toBe('vie 3 ene 2025');
  });
});

describe('groupMovementsByDay', () => {
  it('un gasto de las 9 p. m. queda en su día local, no en el siguiente (UTC)', () => {
    // 16-dic 21:00 en Bogotá = 17-dic 02:00 UTC
    const groups = groupMovementsByDay([tx('2026-12-17T02:00:00.000Z', 'expense', 5_000)], NOW);
    expect(groups[0]?.label).toBe('Ayer');
  });

  it('el neto del día no cuenta transferencias ni metas', () => {
    const groups = groupMovementsByDay(
      [
        tx('2026-12-17T15:00:00.000Z', 'income', 50_000),
        tx('2026-12-17T14:00:00.000Z', 'expense', 20_000),
        tx('2026-12-17T13:00:00.000Z', 'transfer', 99_000),
        tx('2026-12-17T12:00:00.000Z', 'goal_deposit', 7_000),
      ],
      NOW,
    );
    expect(groups).toHaveLength(1);
    expect(groups[0]?.net).toBe(30_000);
    expect(groups[0]?.items).toHaveLength(4);
  });

  it('lista vacía → sin grupos', () => {
    expect(groupMovementsByDay([], NOW)).toEqual([]);
  });

  it('montos enormes no pierden precisión', () => {
    const groups = groupMovementsByDay(
      [
        tx('2026-12-17T15:00:00.000Z', 'income', MAX_AMOUNT),
        tx('2026-12-17T14:00:00.000Z', 'income', MAX_AMOUNT),
      ],
      NOW,
    );
    expect(groups[0]?.net).toBe(MAX_AMOUNT * 2);
    expect(Number.isSafeInteger(groups[0]?.net)).toBe(true);
  });
});

describe('parseAmountInput', () => {
  it('acepta puntos y signos de pesos', () => {
    expect(parseAmountInput('$ 25.000', MAX_AMOUNT)).toBe(25_000);
  });

  it('rechaza vacío, cero y más del máximo', () => {
    expect(parseAmountInput('', MAX_AMOUNT)).toBeNull();
    expect(parseAmountInput('0', MAX_AMOUNT)).toBeNull();
    expect(parseAmountInput('1000000000000', MAX_AMOUNT)).toBeNull();
    expect(parseAmountInput('9'.repeat(40), MAX_AMOUNT)).toBeNull();
  });

  it('el máximo exacto sí vale', () => {
    expect(parseAmountInput('999.999.999.999', MAX_AMOUNT)).toBe(MAX_AMOUNT);
  });
});
