import { newId, SUGGESTED_QUESTIONS } from '@numis/shared';
import { beforeEach, describe, expect, it } from 'vitest';
import { createTestDb } from '@/db/testing/node-sqlite';
import { saveQuickAdd } from '@/features/transactions/service';
import { categoriesRepo, goalsRepo, pocketsRepo, setupRepo, SUGGESTED_CATEGORIES, type RepoContext } from '@/repos';
import { answerQuestion } from './service';

let ctx: RepoContext;
// Martes 15 de diciembre de 2026, mediodía.
const now = new Date(2026, 11, 15, 12, 0);
const id = (name: string) => categoriesRepo.list(ctx).find((c) => c.name === name)?.id ?? '';
const cash = () => pocketsRepo.list(ctx)[0]?.id ?? '';
const spend = (amount: number, category: string, day: number, note: string | null = null, month = 11) =>
  saveQuickAdd(ctx, { type: 'expense', amount, categoryId: id(category), pocketId: cash(), note, occurredAt: new Date(2026, month, day, 10).toISOString() });
const ask = (q: string, hideAmounts = false) => answerQuestion(ctx, q, now, { hideAmounts });

beforeEach(async () => {
  ctx = { db: await createTestDb(), userId: newId(), now: () => now };
  setupRepo.finish(ctx, { categories: SUGGESTED_CATEGORIES, cash: 500_000 });
  spend(20_000, 'Comida', 15, 'Almuerzo');
  spend(5_000, 'Antojos', 14, 'Empanadas');
  spend(80_000, 'Mercado', 10, 'D1');
  spend(30_000, 'Comida', 20, 'Cena', 10); // noviembre
  saveQuickAdd(ctx, { type: 'income', amount: 1_000_000, categoryId: id('Salario'), pocketId: cash(), occurredAt: new Date(2026, 11, 1, 9).toISOString() });
});

describe('Pregúntale a Numis sin IA (HU-90)', () => {
  it('cuánto gasté este mes, con lo que más pesa', () => {
    const a = ask('¿Cuánto gasté este mes?');
    expect(a.intent).toBe('spent');
    expect(a.text).toContain('Este mes llevas $ 105.000 en 3 gastos.');
    expect(a.text).toContain('• Mercado: $ 80.000 (76 %)');
  });

  it('por categoría y periodo, con los mismos números de Reportes', () => {
    expect(ask('¿cuánto gasté en almuerzos?').text).toBe('Este mes llevas $ 20.000 en Comida: el 19 % de lo que gastaste.');
    expect(ask('comida el mes pasado').text).toContain('$ 30.000 en Comida');
    expect(ask('¿cuánto gasté hoy en antojos?').text).toBe('Hoy no tienes gastos en Antojos.');
  });

  it('ingresos, saldo, el gasto más grande y comparar', () => {
    expect(ask('¿cuánto gané este mes?').text).toBe('Este mes te entraron +$ 1.000.000 en 1 ingreso.');
    expect(ask('¿cuánta plata tengo?').text).toContain('Tienes $ 1.365.000 en total.');
    expect(ask('cuánto hay en efectivo').text).toBe('En Efectivo tienes $ 1.365.000.');
    expect(ask('mi gasto más grande este mes').text).toBe('Tu gasto más grande este mes fue −$ 80.000 en Mercado (“D1”), el 10 dic.');
    expect(ask('¿gasté más que el mes pasado?').intent).toBe('compare');
  });

  it('metas, presupuestos, disponible hoy y hormiga', () => {
    expect(ask('¿cómo voy con mis metas?').text).toContain('Todavía no tienes metas');
    goalsRepo.create(ctx, { name: 'Viaje', target_amount: 1_000_000, deadline: '2027-01-31', icon: 'Airplane', color: '#B5562F', purpose: null });
    expect(ask('¿cómo voy con mis metas?').text).toMatch(/^• Viaje: \$ 0 de \$ 1\.000\.000 \(0 %\)\. Para llegar el 31 ene, ahorra \$ [\d.]+ a la semana\.$/);
    expect(ask('presupuestos').text).toContain('No tienes presupuestos');
    expect(ask('¿cuánto puedo gastar hoy?').text).toMatch(/^Hoy puedes gastar \$ [\d.]+\./);
    expect(ask('gastos hormiga').text).toContain('gastos hormiga');
  });

  it('con "ocultar montos" no muestra ninguna cifra de dinero', () => {
    for (const q of [...SUGGESTED_QUESTIONS, '¿cuánto gané?', 'efectivo']) {
      expect(ask(q, true).text, q).not.toMatch(/\$ \d/);
    }
  });

  it('si no entiende, explica qué puede responder y sugiere preguntas', () => {
    const a = ask('cuéntame un chiste');
    expect(a.intent).toBe('unknown');
    expect(a.text).toContain('No entendí');
    expect(a.suggestions.length).toBeGreaterThan(0);
  });

  it('todas las sugerencias tienen respuesta', () => {
    for (const q of SUGGESTED_QUESTIONS) expect(ask(q).intent, q).not.toBe('unknown');
  });
});
