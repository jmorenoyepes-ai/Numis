'use client';

import {
  SUGGESTED_QUESTIONS,
  type Category,
  type Goal,
  type Pocket,
  type Transaction,
} from '@numis/shared';
import React, { useEffect, useRef, useState } from 'react';
import { answerQuestion } from './assistantAnswer';

interface WebAssistantSectionProps {
  transactions: readonly Transaction[];
  categories: readonly Category[];
  pockets: readonly Pocket[];
  goals: readonly Goal[];
  /** `profile.prefs` (umbral de gastos hormiga). */
  prefs?: Record<string, unknown> | null;
  now: Date;
  /** Ojito del panel (RF-SET-04): con montos ocultos el chat tampoco muestra cifras. */
  hidden?: boolean;
}

interface ChatMsg {
  id: number;
  from: 'me' | 'numis';
  text: string;
}

const MAX_QUESTION = 200;

/** "Pregúntale a Numis" en el panel web (HU-90): mismas respuestas que el celular, sin IA. */
export function WebAssistantSection({
  transactions,
  categories,
  pockets,
  goals,
  prefs,
  now,
  hidden = false,
}: WebAssistantSectionProps) {
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      id: 0,
      from: 'numis',
      text: 'Hola. Pregúntame por tus gastos, ingresos, metas o saldo disponible. Respondo al instante con tus propios movimientos.',
    },
  ]);
  const [suggestions, setSuggestions] = useState<string[]>(SUGGESTED_QUESTIONS.slice(0, 5));
  const [draft, setDraft] = useState('');
  const nextId = useRef(1);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages]);

  const send = (q: string) => {
    const text = q.trim().slice(0, MAX_QUESTION);
    if (!text) return;
    const answer = answerQuestion(
      { transactions, categories, pockets, goals, prefs },
      text,
      now,
      { hideAmounts: hidden },
    );
    setMessages((prev) => [
      ...prev,
      { id: nextId.current++, from: 'me', text },
      { id: nextId.current++, from: 'numis', text: answer.text },
    ]);
    setSuggestions(
      answer.suggestions.length > 0 ? answer.suggestions : SUGGESTED_QUESTIONS.slice(0, 5),
    );
    setDraft('');
  };

  return (
    <section style={{ display: 'grid', gap: 16 }}>
      <div className="card" style={{ padding: 20, display: 'grid', gap: 14, minWidth: 0 }}>
        <div style={{ display: 'grid', gap: 4 }}>
          <h2 className="font-display" style={{ fontSize: 22 }}>
            Pregúntale a Numis
          </h2>
          <p style={{ fontSize: 13, color: 'var(--ink-muted)' }}>
            Consulta rápida sobre tus gastos, ingresos, bolsillos y metas sin salir del panel.
          </p>
        </div>

        <div
          ref={listRef}
          role="log"
          aria-live="polite"
          aria-label="Conversación con Numis"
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
                minWidth: 0,
                padding: '10px 14px',
                borderRadius: 16,
                background: m.from === 'me' ? 'var(--primary)' : 'var(--surface)',
                color: m.from === 'me' ? 'var(--on-primary)' : 'var(--ink)',
                border: m.from === 'me' ? 'none' : '1px solid var(--border)',
                fontSize: 14,
                lineHeight: 1.5,
                whiteSpace: 'pre-line',
                overflowWrap: 'anywhere',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {m.text}
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {suggestions.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => send(q)}
              className="btn btn-secondary"
              style={{ padding: '6px 12px', fontSize: 12, maxWidth: '100%', whiteSpace: 'normal' }}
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
          style={{ display: 'flex', gap: 10, minWidth: 0 }}
        >
          <input
            className="input"
            type="text"
            value={draft}
            maxLength={MAX_QUESTION}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Escribe tu pregunta…"
            aria-label="Escribe tu pregunta"
            style={{ minWidth: 0, flex: 1 }}
          />
          <button type="submit" className="btn btn-primary" disabled={!draft.trim()}>
            Preguntar
          </button>
        </form>
      </div>
    </section>
  );
}
