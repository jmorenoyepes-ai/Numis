import { newId } from '@numis/shared';
import { beforeEach, describe, expect, it } from 'vitest';
import { createTestDb } from '@/db/testing/node-sqlite';
import { parsePrefill, voiceHref } from '@/features/pocketMode/service';
import { categoriesRepo, setupRepo, SUGGESTED_CATEGORIES, transactionsRepo, type RepoContext } from '@/repos';
import { handEntryHref, parseVoiceParams, registerByVoice } from './service';

let ctx: RepoContext;
const clock = new Date(2026, 11, 17, 12, 0);
const categoryId = (name: string) => categoriesRepo.list(ctx).find((c) => c.name === name)?.id;

beforeEach(async () => {
  ctx = { db: await createTestDb(), userId: newId(), now: () => clock };
  setupRepo.finish(ctx, { categories: SUGGESTED_CATEGORIES, cash: 100_000 });
});

describe('registro por voz sin abrir la app (HU-80)', () => {
  it('"Numis, gasté 20 mil en almuerzo" se guarda de una', () => {
    const outcome = registerByVoice(ctx, 'Numis, gasté 20 mil en almuerzo', 'widget');
    expect(outcome).toMatchObject({ kind: 'saved', message: 'Listo: −$ 20.000 en Comida' });
    const [saved] = transactionsRepo.list(ctx);
    expect(saved).toMatchObject({ type: 'expense', amount: 20_000, category_id: categoryId('Comida'), note: 'Almuerzo', source: 'widget' });
  });

  it('ingresos también: "me pagaron 2 palos de la quincena"', () => {
    expect(registerByVoice(ctx, 'me pagaron 2 palos de la quincena', 'shortcut')).toMatchObject({
      kind: 'saved',
      message: 'Listo: +$ 2.000.000 en Salario',
    });
  });

  it('sin monto o sin categoría no guarda: pide solo lo que falta', () => {
    expect(registerByVoice(ctx, 'compré una empanada', 'widget')).toMatchObject({ kind: 'needs-input', missing: 'amount' });
    expect(registerByVoice(ctx, 'gasté 7 mil', 'widget')).toMatchObject({ kind: 'needs-input', missing: 'category', draft: { amount: 7_000 } });
    expect(transactionsRepo.list(ctx)).toHaveLength(0);
  });

  it('se puede deshacer (borrado lógico)', () => {
    const outcome = registerByVoice(ctx, '3 mil de bus', 'widget');
    if (outcome.kind !== 'saved') throw new Error('no guardó');
    transactionsRepo.remove(ctx, outcome.transactionId);
    expect(transactionsRepo.list(ctx)).toHaveLength(0);
  });

  it('el enlace numis://bolsillo/voz?texto=… lleva la frase (atajo de Siri)', () => {
    const href = voiceHref('shortcut', 'gasté 5 mil en empanadas');
    expect(href).toBe('/bolsillo/voz?from=shortcut&texto=gast%C3%A9%205%20mil%20en%20empanadas');
    const query = Object.fromEntries(new URLSearchParams(href.split('?')[1]));
    expect(parseVoiceParams(query)).toEqual({ from: 'shortcut', text: 'gasté 5 mil en empanadas' });
    expect(parseVoiceParams({ from: 'widget' })).toEqual({ from: 'widget', text: null });
  });

  it('completar a mano lleva el monto, la categoría y la nota que ya escuchó (prueba del 17 dic)', () => {
    const outcome = registerByVoice(ctx, 'gasté 20 mil en algo raro', 'widget');
    if (outcome.kind !== 'needs-input') throw new Error('no debía guardar');
    const href = handEntryHref(outcome.draft);
    expect(href).toMatch(/^\/bolsillo\/registro\?type=expense&monto=20000/);
    const prefill = parsePrefill(Object.fromEntries(new URLSearchParams(href.split('?')[1])));
    expect(prefill.amount).toBe(20_000);
    expect(prefill.note).toBe(outcome.draft.note);
    expect(parsePrefill({ monto: '-5' }).amount).toBeNull();
    expect(parsePrefill({ monto: '0' }).amount).toBeNull();
  });
});
