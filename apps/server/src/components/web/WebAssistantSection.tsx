'use client';

import {
  buildReport,
  formatCOP,
  parseQuestion,
  pocketBalances,
  savedByGoal,
  shiftPeriod,
  SUGGESTED_QUESTIONS,
  type Category,
  type Goal,
  type Pocket,
  type Transaction,
} from '@numis/shared';
import React, { useMemo, useRef, useState } from 'react';

interface WebAssistantSectionProps {
  transactions: readonly Transaction[];
  categories: readonly Category[];
  pockets: readonly Pocket[];
  goals: readonly Goal[];
  now: Date;
}

interface ChatMsg {
  id: number;
  from: 'me' | 'numis';
  text: string;
}

export function WebAssistantSection({
  transactions,
  categories,
  pockets,
  goals,
  now,
}: WebAssistantSectionProps) {
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      id: 0,
      from: 'numis',
      text: 'Hola. Pregúntame por tus gastos, ingresos, metas o saldo disponible. Respondo al instante con tus propios movimientos.',
    },
  ]);
  const [draft, setDraft] = useState('');
  const nextId = useRef(1);

  const balances = useMemo(
    () =>
      pocketBalances(
        pockets.map((p) => ({ ...p, include_in_total: true })),
        transactions,
      ),
    [pockets, transactions],
  );
  const goalSaved = useMemo(() => savedByGoal(transactions), [transactions]);
  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const answerText = (question: string): string => {
    const intent = parseQuestion(
      question,
      {
        categories: categories.map((c) => ({ id: c.id, name: c.name, kind: c.kind })),
        pockets: pockets.map((p) => ({ id: p.id, name: p.name })),
        goals: goals.map((g) => ({ id: g.id, name: g.name })),
      },
      now,
    );

    if (intent.kind === 'spent') {
      const rep = buildReport(transactions, { period: intent.when.period, date: intent.when.date, today: now });
      if (intent.categoryId) {
        const cat = catMap.get(intent.categoryId);
        const entry = rep.byCategory.find((x) => x.categoryId === intent.categoryId);
        const total = entry?.amount ?? 0;
        return `En ${intent.when.label} gastaste ${formatCOP(total)} en ${cat?.name ?? 'esa categoría'}.`;
      }
      return `En ${intent.when.label} llevas ${formatCOP(rep.expense)} en gastos.`;
    }

    if (intent.kind === 'earned') {
      const rep = buildReport(transactions, { period: intent.when.period, date: intent.when.date, today: now });
      return `En ${intent.when.label} registraste ${formatCOP(rep.income)} en ingresos.`;
    }

    if (intent.kind === 'biggest') {
      const rep = buildReport(transactions, { period: intent.when.period, date: intent.when.date, today: now });
      const top = rep.byCategory[0];
      if (!top) return `No hay gastos registrados en ${intent.when.label}.`;
      const cat = top.categoryId ? catMap.get(top.categoryId)?.name ?? 'Sin categoría' : 'Sin categoría';
      return `Tu mayor gasto en ${intent.when.label} fue en ${cat}: ${formatCOP(top.amount)}.`;
    }

    if (intent.kind === 'compare') {
      const curr = buildReport(transactions, { period: intent.when.period, date: intent.when.date, today: now });
      const prevDate = shiftPeriod(intent.when.period, intent.when.date, -1);
      const prev = buildReport(transactions, { period: intent.when.period, date: prevDate, today: now });
      const diff = curr.expense - prev.expense;
      if (diff === 0) return `Gastaste exactamente lo mismo que el período anterior (${formatCOP(curr.expense)}).`;
      return diff > 0
        ? `Gastaste ${formatCOP(diff)} más que el período anterior (${formatCOP(curr.expense)} frente a ${formatCOP(prev.expense)}).`
        : `Gastaste ${formatCOP(Math.abs(diff))} menos que el período anterior (${formatCOP(curr.expense)} frente a ${formatCOP(prev.expense)}).`;
    }

    if (intent.kind === 'balance') {
      if (intent.pocketId) {
        const p = pockets.find((x) => x.id === intent.pocketId);
        return `En ${p?.name ?? 'ese bolsillo'} tienes ${formatCOP(balances.get(intent.pocketId) ?? 0)}.`;
      }
      let total = 0;
      for (const p of pockets) total += balances.get(p.id) ?? 0;
      return `Tu saldo total entre bolsillos es ${formatCOP(total)}.`;
    }

    if (intent.kind === 'goals') {
      if (goals.length === 0) return 'Aún no tienes metas creadas. Puedes crear una en la pestaña Metas.';
      const lines = goals.slice(0, 4).map((g) => {
        const saved = goalSaved.get(g.id) ?? 0;
        const pct = g.target_amount > 0 ? Math.min(100, Math.round((saved / g.target_amount) * 100)) : 0;
        return `${g.name}: ${formatCOP(saved)} de ${formatCOP(g.target_amount)} (${pct}%)`;
      });
      return `Así van tus metas: ${lines.join(' · ')}.`;
    }

    if (intent.kind === 'available_today') {
      const monthRep = buildReport(transactions, { period: 'month', date: now, today: now });
      const free = monthRep.income - monthRep.expense;
      return free > 0
        ? `Este mes tienes un margen neto de ${formatCOP(free)} entre tus ingresos y gastos.`
        : `Este mes tus gastos superan tus ingresos por ${formatCOP(Math.abs(free))}.`;
    }

    if (intent.kind === 'help') {
      return 'Puedes preguntarme cosas como «¿Cuánto gasté este mes?», «¿En qué se me va la plata?» o «¿Cómo voy con mis metas?».';
    }

    return 'No estoy seguro de qué dato buscas. Prueba tocando una de las preguntas sugeridas de abajo.';
  };

  const send = (q: string) => {
    const text = q.trim();
    if (!text) return;
    const reply = answerText(text);
    setMessages((prev) => [
      ...prev,
      { id: nextId.current++, from: 'me', text },
      { id: nextId.current++, from: 'numis', text: reply },
    ]);
    setDraft('');
  };

  return (
    <section style={{ display: 'grid', gap: 16 }}>
      <div className="card" style={{ padding: 20, display: 'grid', gap: 14 }}>
        <div style={{ display: 'grid', gap: 4 }}>
          <h2 className="font-display" style={{ fontSize: 22 }}>
            Pregúntale a Numis
          </h2>
          <p style={{ fontSize: 13, color: 'var(--ink-muted)' }}>
            Consulta rápida sobre tus gastos, ingresos, bolsillos y metas sin salir del panel.
          </p>
        </div>

        <div
          style={{
            display: 'grid',
            gap: 10,
            maxHeight: 360,
            overflowY: 'auto',
            padding: 12,
            borderRadius: 16,
            background: 'var(--surface-2)',
          }}
        >
          {messages.map((m) => (
            <div
              key={m.id}
              style={{
                justifySelf: m.from === 'me' ? 'end' : 'start',
                maxWidth: '84%',
                padding: '10px 14px',
                borderRadius: 16,
                background: m.from === 'me' ? 'var(--primary)' : 'var(--surface)',
                color: m.from === 'me' ? 'var(--on-primary)' : 'var(--ink)',
                border: m.from === 'me' ? 'none' : '1px solid var(--border)',
                fontSize: 14,
                lineHeight: 1.5,
              }}
            >
              {m.text}
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {SUGGESTED_QUESTIONS.slice(0, 5).map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => send(q)}
              className="btn btn-secondary"
              style={{ padding: '6px 12px', fontSize: 12 }}
            >
              {q}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            send(draft);
          }}
          style={{ display: 'flex', gap: 10 }}
        >
          <input
            className="input"
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Escribe tu pregunta…"
            aria-label="Escribe tu pregunta"
          />
          <button type="submit" className="btn btn-primary" disabled={!draft.trim()}>
            Preguntar
          </button>
        </form>
      </div>
    </section>
  );
}
