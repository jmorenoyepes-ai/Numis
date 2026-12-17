'use client';

import {
  buildReport,
  csvFileName,
  formatCOP,
  goalStatus,
  movementsToCsv,
  pocketBalances,
  savedByGoal,
  savingsPlan,
  type Period,
  type Transaction,
} from '@numis/shared';
import Link from 'next/link';
import React, { useMemo, useState, useSyncExternalStore } from 'react';

import {
  DEMO_CATEGORIES,
  DEMO_GOALS,
  DEMO_POCKETS,
  DEMO_TRANSACTIONS,
  DEMO_USER_ID,
} from '@/components/web/demoData';
import {
  NumberTicker,
  SpotlightCard,
  TiltGlareCard,
} from '@/components/web/MotionPrimitives';
import { EyeIcon, NumisLogoMark, ThemeToggle } from '@/components/web/NumisBrand';
import {
  clearWebSession,
  readWebSession,
  subscribeWebSession,
  userInitials,
} from '@/components/web/webSession';

type TabKey = 'home' | 'movements' | 'reports' | 'goals' | 'settings';

const REF_NOW = new Date('2026-12-17T12:00:00.000Z');
const KEYPAD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0', '⌫'] as const;
const DAILY_BUDGET = 90000;

export default function WebPanelPage() {
  const session = useSyncExternalStore(subscribeWebSession, readWebSession, () => null);
  const [tab, setTab] = useState<TabKey>('home');
  const [period, setPeriod] = useState<Period>('week');
  const [pocketFilter, setPocketFilter] = useState<string | undefined>(undefined);
  const [hidden, setHidden] = useState(false);
  const [antThreshold, setAntThreshold] = useState(15000);

  const [transactions, setTransactions] = useState<Transaction[]>(DEMO_TRANSACTIONS);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'expense' | 'income'>('all');

  // Interactive chart hover states (only in Reportes)
  const [hoveredBarIdx, setHoveredBarIdx] = useState<number | null>(null);
  const [hoveredSliceIdx, setHoveredSliceIdx] = useState<number | null>(null);

  // Quick-add modal (+) with Numis numeric keypad
  const [quickOpen, setQuickOpen] = useState(false);
  const [newDigits, setNewDigits] = useState('15000');
  const [newNote, setNewNote] = useState('');
  const [newKind, setNewKind] = useState<'expense' | 'income'>('expense');
  const [newCategoryId, setNewCategoryId] = useState(DEMO_CATEGORIES[0].id);
  const [newPocketId, setNewPocketId] = useState(DEMO_POCKETS[0].id);

  const catById = useMemo(() => new Map(DEMO_CATEGORIES.map((c) => [c.id, c])), []);
  const pocketById = useMemo(() => new Map(DEMO_POCKETS.map((p) => [p.id, p])), []);
  const goalById = useMemo(() => new Map(DEMO_GOALS.map((g) => [g.id, g])), []);

  const balances = useMemo(
    () =>
      pocketBalances(
        DEMO_POCKETS.map((p) => ({ ...p, include_in_total: true })),
        transactions,
      ),
    [transactions],
  );

  const totalBalance = useMemo(() => {
    let sum = 0;
    for (const p of DEMO_POCKETS) sum += balances.get(p.id) ?? 0;
    return sum;
  }, [balances]);

  const spentToday = useMemo(
    () =>
      transactions
        .filter((t) => t.type === 'expense' && t.occurred_at.slice(0, 10) === '2026-12-17')
        .reduce((acc, t) => acc + t.amount, 0),
    [transactions],
  );
  const availableToday = Math.max(0, DAILY_BUDGET - spentToday);
  const availableRatio = Math.max(0, Math.min(1, availableToday / DAILY_BUDGET));

  const report = useMemo(
    () =>
      buildReport(transactions, {
        period,
        date: REF_NOW,
        today: REF_NOW,
        pocketId: pocketFilter,
      }),
    [transactions, period, pocketFilter],
  );

  const savedMap = useMemo(() => savedByGoal(transactions), [transactions]);
  const visibleBars = useMemo(() => report.bars.slice(-10), [report.bars]);
  const maxBar = useMemo(
    () => Math.max(1, ...visibleBars.flatMap((b) => [b.income, b.expense])),
    [visibleBars],
  );

  const filteredMovements = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
      if (pocketFilter && tx.pocket_id !== pocketFilter) return false;
      if (!q) return true;
      const cat = tx.category_id ? catById.get(tx.category_id)?.name ?? '' : '';
      const pocket = pocketById.get(tx.pocket_id)?.name ?? '';
      return (
        (tx.note ?? '').toLowerCase().includes(q) ||
        cat.toLowerCase().includes(q) ||
        pocket.toLowerCase().includes(q)
      );
    });
  }, [transactions, typeFilter, pocketFilter, search, catById, pocketById]);

  const handleExportCsv = () => {
    const csv = movementsToCsv(
      transactions.map((tx) => ({
        type: tx.type,
        amount: tx.amount,
        occurred_at: tx.occurred_at,
        category: tx.category_id ? catById.get(tx.category_id)?.name ?? null : null,
        pocket: pocketById.get(tx.pocket_id)?.name ?? 'Bolsillo',
        to_pocket: tx.to_pocket_id ? pocketById.get(tx.to_pocket_id)?.name ?? null : null,
        goal: tx.goal_id ? goalById.get(tx.goal_id)?.name ?? null : null,
        note: tx.note,
      })),
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = csvFileName(new Date());
    link.click();
    URL.revokeObjectURL(url);
  };

  const handlePadKey = (key: string) => {
    if (key === '⌫') {
      setNewDigits((prev) => prev.slice(0, -1));
      return;
    }
    setNewDigits((prev) => {
      const next = (prev + key).replace(/^0+/, '');
      return next.length > 9 ? prev : next;
    });
  };

  const handleQuickSave = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(newDigits) || 0;
    if (parsed <= 0) return;
    const nowIso = new Date().toISOString();
    const created: Transaction = {
      id: `demo-${Date.now()}`,
      user_id: DEMO_USER_ID,
      type: newKind,
      amount: parsed,
      pocket_id: newPocketId,
      category_id: newCategoryId,
      to_pocket_id: null,
      goal_id: null,
      note: newNote.trim() || null,
      source: 'manual',
      recurring_rule_id: null,
      occurred_at: REF_NOW.toISOString(),
      created_at: nowIso,
      updated_at: nowIso,
      deleted_at: null,
      server_version: 1,
    };
    setTransactions((prev) => [created, ...prev]);
    setNewDigits('');
    setNewNote('');
    setQuickOpen(false);
  };

  const mask = (formatted: string) => (hidden ? '$ ••••••' : formatted);

  const ringR = 40;
  const ringCirc = 2 * Math.PI * ringR;
  const ringOffset = ringCirc * (1 - (hidden ? 0 : availableRatio));

  const donutR = 54;
  const donutCirc = 2 * Math.PI * donutR;
  const activeSlice =
    hoveredSliceIdx !== null ? report.byCategory[hoveredSliceIdx] : undefined;

  return (
    <div className="terracota-backdrop" style={{ paddingBottom: 64 }}>
      {/* Apple macOS / iPadOS Liquid Glass Top Navigation (Web-native, no bottom phone bar) */}
      <div style={{ padding: '16px 24px 0', position: 'relative', zIndex: 20 }}>
        <header
          className="nav-sticky anim-fade-up"
          style={{ maxWidth: 980, padding: '8px 12px 8px 16px', flexWrap: 'wrap' }}
        >
          <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <NumisLogoMark size={34} />
            <div>
              <div style={{ fontWeight: 700, fontSize: 15 }}>
                {session ? `Hola, ${session.displayName}` : 'Numis'}
              </div>
              <div style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
                {session ? `@${session.username}` : 'Vista demo'}
              </div>
            </div>
          </Link>

          <nav
            aria-label="Navegación principal"
            style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}
          >
            {(
              [
                ['home', 'Inicio'],
                ['movements', 'Movimientos'],
                ['reports', 'Reportes'],
                ['goals', 'Metas'],
              ] as const
            ).map(([key, label]) => {
              const active = tab === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTab(key)}
                  className={active ? 'btn btn-primary' : 'btn btn-ghost'}
                  style={{ padding: '9px 14px', fontSize: 13 }}
                >
                  {label}
                </button>
              );
            })}
          </nav>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              onClick={() => setQuickOpen(true)}
              className="btn btn-secondary"
              style={{ padding: '9px 14px', fontSize: 13 }}
            >
              + Anotar
            </button>
            <ThemeToggle />
            {session ? (
              <button
                type="button"
                onClick={() => setTab(tab === 'settings' ? 'home' : 'settings')}
                aria-label="Abrir ajustes"
                className={tab === 'settings' ? 'btn btn-primary' : 'btn btn-secondary'}
                style={{
                  width: 38,
                  height: 38,
                  padding: 0,
                  borderRadius: 19,
                  fontWeight: 700,
                }}
              >
                {userInitials(session.displayName)}
              </button>
            ) : (
              <Link
                href="/login"
                className="btn btn-primary"
                style={{ padding: '9px 14px', fontSize: 13 }}
              >
                Iniciar sesión
              </Link>
            )}
          </div>
        </header>
      </div>

      {/* Focused single-column workspace (max 860px, calm like mobile) */}
      <main
        className="container"
        style={{
          maxWidth: 860,
          paddingTop: 26,
          position: 'relative',
          zIndex: 1,
          display: 'grid',
          gap: 20,
        }}
      >
        {/* 1. INICIO (calm: Hero Disponible hoy + Bolsillos + Últimos 3 movimientos) */}
        {tab === 'home' ? (
          <>
            <SpotlightCard className="anim-fade-up" style={{ padding: 26, display: 'grid', gap: 18 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink-muted)' }}>
                  Disponible hoy
                </span>
                <button
                  type="button"
                  onClick={() => setHidden((v) => !v)}
                  aria-label={hidden ? 'Mostrar saldos' : 'Ocultar saldos'}
                  title={hidden ? 'Mostrar saldos' : 'Ocultar saldos'}
                  className="btn btn-secondary"
                  style={{ width: 36, height: 36, padding: 0, borderRadius: 18 }}
                >
                  <EyeIcon hidden={hidden} size={17} />
                </button>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 22, flexWrap: 'wrap' }}>
                <svg width={96} height={96} viewBox="0 0 96 96" aria-hidden="true">
                  <circle
                    cx="48"
                    cy="48"
                    r={ringR}
                    fill="none"
                    stroke="var(--surface-2)"
                    strokeWidth="9"
                  />
                  <circle
                    cx="48"
                    cy="48"
                    r={ringR}
                    fill="none"
                    stroke={availableToday === 0 ? 'var(--danger)' : 'var(--primary)'}
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeDasharray={ringCirc}
                    strokeDashoffset={ringOffset}
                    transform="rotate(-90 48 48)"
                    style={{ transition: 'stroke-dashoffset 520ms cubic-bezier(0.22, 1, 0.36, 1)' }}
                  />
                  <text
                    x="48"
                    y="53"
                    textAnchor="middle"
                    fill="var(--ink)"
                    fontSize="14"
                    fontWeight="700"
                  >
                    {hidden ? '••%' : `${Math.round(availableRatio * 100)}%`}
                  </text>
                </svg>

                <div style={{ flex: 1, minWidth: 200 }}>
                  <div
                    className="font-display tabular-nums"
                    style={{ fontSize: 'clamp(2rem, 4vw, 2.8rem)', fontWeight: 600, letterSpacing: '-0.03em' }}
                  >
                    {hidden ? '$ ••••••' : <NumberTicker value={availableToday} prefix="$ " formatCop durationMs={450} />}
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--ink-muted)', marginTop: 4 }}>
                    Saldo total: <strong className="tabular-nums">{mask(formatCOP(totalBalance))}</strong>
                  </div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div style={{ background: 'var(--income-soft)', borderRadius: 14, padding: '12px 14px' }}>
                  <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--income)' }}>
                    Ingresos del mes
                  </div>
                  <div className="tabular-nums" style={{ fontSize: 18, fontWeight: 700, color: 'var(--income)', marginTop: 4 }}>
                    {hidden ? '••••••' : formatCOP(report.income, 'plus')}
                  </div>
                </div>
                <div style={{ background: 'var(--surface-2)', borderRadius: 14, padding: '12px 14px' }}>
                  <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--ink-muted)' }}>
                    Gastos del mes
                  </div>
                  <div className="tabular-nums" style={{ fontSize: 18, fontWeight: 700, marginTop: 4 }}>
                    {hidden ? '••••••' : formatCOP(report.expense, 'minus')}
                  </div>
                </div>
              </div>
            </SpotlightCard>

            {/* Compact Bolsillos */}
            <section style={{ display: 'grid', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--ink-muted)' }}>
                  Tus bolsillos
                </span>
                <button
                  type="button"
                  onClick={() => setTab('settings')}
                  className="btn btn-ghost"
                  style={{ padding: '4px 8px', fontSize: 12 }}
                >
                  Gestionar →
                </button>
              </div>
              <div className="stats-3">
                {DEMO_POCKETS.map((p) => {
                  const bal = balances.get(p.id) ?? 0;
                  const active = pocketFilter === p.id;
                  return (
                    <TiltGlareCard
                      key={p.id}
                      onClick={() => setPocketFilter(active ? undefined : p.id)}
                      className="card"
                      style={{
                        cursor: 'pointer',
                        padding: '14px 16px',
                        borderColor: active ? 'var(--primary)' : 'var(--border)',
                        background: active ? 'var(--primary-soft)' : 'var(--surface)',
                      }}
                    >
                      <div style={{ fontSize: 12, color: 'var(--ink-muted)', fontWeight: 600 }}>
                        {p.name}
                      </div>
                      <div className="font-display tabular-nums" style={{ fontSize: 22, fontWeight: 600, marginTop: 4 }}>
                        {mask(formatCOP(bal))}
                      </div>
                    </TiltGlareCard>
                  );
                })}
              </div>
            </section>

            {/* Recent 3 movements */}
            <section className="card anim-fade-up" style={{ display: 'grid', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 700, fontSize: 15 }}>Últimos movimientos</span>
                <button
                  type="button"
                  onClick={() => setTab('movements')}
                  className="btn btn-ghost"
                  style={{ padding: '4px 8px', fontSize: 12, color: 'var(--primary)' }}
                >
                  Ver todos →
                </button>
              </div>

              <div style={{ display: 'grid', gap: 8 }}>
                {transactions.slice(0, 3).map((tx) => {
                  const cat = tx.category_id ? catById.get(tx.category_id)?.name : undefined;
                  const pocket = pocketById.get(tx.pocket_id)?.name ?? 'Bolsillo';
                  const sign = tx.type === 'income' ? 'plus' : tx.type === 'expense' ? 'minus' : 'none';
                  return (
                    <div
                      key={tx.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '10px 12px',
                        borderRadius: 12,
                        background: 'var(--surface-2)',
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 14 }}>
                          {tx.note || cat || 'Movimiento'}
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                          {cat ? `${cat} · ` : ''}
                          {pocket}
                        </div>
                      </div>
                      <div
                        className="tabular-nums"
                        style={{
                          fontWeight: 700,
                          color: tx.type === 'income' ? 'var(--income)' : 'var(--ink)',
                        }}
                      >
                        {hidden ? '••••••' : formatCOP(tx.amount, sign)}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </>
        ) : null}

        {/* 2. MOVIMIENTOS */}
        {tab === 'movements' ? (
          <div className="ledger-tape anim-fade-up" style={{ padding: '22px 24px 30px', display: 'grid', gap: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <h1 className="font-display" style={{ margin: 0, fontSize: 26 }}>
                Movimientos
              </h1>
              <button
                type="button"
                onClick={() => setHidden((v) => !v)}
                aria-label={hidden ? 'Mostrar saldos' : 'Ocultar saldos'}
                title={hidden ? 'Mostrar saldos' : 'Ocultar saldos'}
                className="btn btn-secondary"
                style={{ width: 36, height: 36, padding: 0, borderRadius: 18 }}
              >
                <EyeIcon hidden={hidden} size={17} />
              </button>
            </div>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'space-between' }}>
              <input
                className="input"
                style={{ maxWidth: 280 }}
                placeholder="Buscar por nota, categoría o bolsillo..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <div style={{ display: 'flex', gap: 6 }}>
                {(['all', 'expense', 'income'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTypeFilter(t)}
                    className={typeFilter === t ? 'btn btn-primary' : 'btn btn-secondary'}
                    style={{ padding: '8px 12px', fontSize: 13 }}
                  >
                    {t === 'all' ? 'Todos' : t === 'expense' ? 'Gastos' : 'Ingresos'}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'grid', gap: 8 }}>
              {filteredMovements.map((tx) => {
                const cat = tx.category_id ? catById.get(tx.category_id)?.name : undefined;
                const pocket = pocketById.get(tx.pocket_id)?.name ?? 'Bolsillo';
                const sign = tx.type === 'income' ? 'plus' : tx.type === 'expense' ? 'minus' : 'none';
                return (
                  <div
                    key={tx.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '12px 14px',
                      borderRadius: 14,
                      background: 'var(--surface-2)',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>
                        {tx.note || cat || 'Movimiento'}
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                        {cat ? `${cat} · ` : ''}
                        {pocket} · {tx.occurred_at.slice(0, 10)}
                      </div>
                    </div>
                    <div
                      className="tabular-nums"
                      style={{
                        fontWeight: 700,
                        color: tx.type === 'income' ? 'var(--income)' : 'var(--ink)',
                      }}
                    >
                      {hidden ? '••••••' : formatCOP(tx.amount, sign)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}

        {/* 3. REPORTES (charts live here, just like the mobile app!) */}
        {tab === 'reports' ? (
          <div style={{ display: 'grid', gap: 18 }}>
            <div
              className="card anim-fade-up"
              style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}
            >
              <h1 className="font-display" style={{ margin: 0, fontSize: 26 }}>
                Reportes
              </h1>
              <div style={{ display: 'flex', gap: 6 }}>
                {(['day', 'week', 'month'] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPeriod(p)}
                    className={period === p ? 'btn btn-primary' : 'btn btn-secondary'}
                    style={{ padding: '8px 14px', fontSize: 13 }}
                  >
                    {p === 'day' ? 'Día' : p === 'week' ? 'Semana' : 'Mes'}
                  </button>
                ))}
              </div>
            </div>

            <div className="charts-2">
              <div className="card" style={{ display: 'grid', gap: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  <span style={{ fontWeight: 700, fontSize: 15 }}>Ingresos vs Gastos</span>
                  {hoveredBarIdx !== null && visibleBars[hoveredBarIdx] ? (
                    <span className="pill" style={{ background: 'var(--surface-2)', fontSize: 12 }}>
                      {visibleBars[hoveredBarIdx].start.getDate()}/
                      {visibleBars[hoveredBarIdx].start.getMonth() + 1}:{' '}
                      {hidden ? '••••' : formatCOP(visibleBars[hoveredBarIdx].expense, 'minus')}
                    </span>
                  ) : null}
                </div>

                <div
                  style={{
                    height: 195,
                    display: 'flex',
                    alignItems: 'flex-end',
                    gap: 8,
                    padding: '16px 12px 8px',
                    background: 'var(--surface-2)',
                    borderRadius: 16,
                  }}
                >
                  {visibleBars.map((bar, idx) => {
                    const incH = bar.income > 0 ? Math.max(10, Math.round((bar.income / maxBar) * 100)) : 0;
                    const expH = bar.expense > 0 ? Math.max(10, Math.round((bar.expense / maxBar) * 100)) : 0;
                    const label =
                      period === 'day'
                        ? `${bar.start.getHours()}h`
                        : `${bar.start.getDate()}/${bar.start.getMonth() + 1}`;
                    return (
                      <div
                        key={idx}
                        onMouseEnter={() => setHoveredBarIdx(idx)}
                        onMouseLeave={() => setHoveredBarIdx(null)}
                        style={{
                          flex: 1,
                          height: '100%',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'flex-end',
                          gap: 6,
                          cursor: 'crosshair',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 3, height: '100%' }}>
                          {incH > 0 ? (
                            <div
                              className="anim-bar"
                              style={{ width: 10, height: `${incH}%`, borderRadius: 5, background: 'var(--income)' }}
                            />
                          ) : null}
                          {expH > 0 ? (
                            <div
                              className="anim-bar"
                              style={{ width: 10, height: `${expH}%`, borderRadius: 5, background: 'var(--primary)' }}
                            />
                          ) : null}
                        </div>
                        <span style={{ fontSize: 11, color: 'var(--ink-muted)' }}>{label}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <SpotlightCard style={{ display: 'grid', gap: 12 }}>
                <span style={{ fontWeight: 700, fontSize: 15 }}>Gastos por categoría</span>
                <div style={{ display: 'flex', justifyContent: 'center', position: 'relative' }}>
                  <svg width={140} height={140} viewBox="0 0 150 150">
                    <circle cx="75" cy="75" r={donutR} fill="none" stroke="var(--surface-2)" strokeWidth="16" />
                    {(() => {
                      let offset = 0;
                      return report.byCategory.map((slice, idx) => {
                        const dash = (slice.percent / 100) * donutCirc;
                        const cat = slice.categoryId ? catById.get(slice.categoryId) : undefined;
                        const el = (
                          <circle
                            key={slice.categoryId ?? idx}
                            cx="75"
                            cy="75"
                            r={donutR}
                            fill="none"
                            stroke={cat?.color ?? 'var(--primary)'}
                            strokeWidth={hoveredSliceIdx === idx ? 20 : 16}
                            strokeDasharray={`${dash} ${donutCirc - dash}`}
                            strokeDashoffset={-offset}
                            transform="rotate(-90 75 75)"
                            onMouseEnter={() => setHoveredSliceIdx(idx)}
                            onMouseLeave={() => setHoveredSliceIdx(null)}
                            style={{ cursor: 'pointer', transition: 'stroke-width 180ms ease' }}
                          />
                        );
                        offset += dash;
                        return el;
                      });
                    })()}
                  </svg>
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      display: 'grid',
                      placeItems: 'center',
                      pointerEvents: 'none',
                      textAlign: 'center',
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
                        {activeSlice
                          ? (activeSlice.categoryId ? catById.get(activeSlice.categoryId)?.name : 'Otros')
                          : 'Total'}
                      </div>
                      <div className="tabular-nums" style={{ fontWeight: 700, fontSize: 13 }}>
                        {hidden
                          ? '••••'
                          : formatCOP(activeSlice ? activeSlice.amount : report.expense)}
                      </div>
                    </div>
                  </div>
                </div>
              </SpotlightCard>
            </div>
          </div>
        ) : null}

        {/* 4. METAS */}
        {tab === 'goals' ? (
          <div style={{ display: 'grid', gap: 16 }}>
            <h1 className="font-display" style={{ margin: 0, fontSize: 26 }}>
              Metas
            </h1>
            <div className="charts-2">
              {DEMO_GOALS.map((goal) => {
                const saved = savedMap.get(goal.id) ?? 0;
                const status = goalStatus(
                  {
                    targetAmount: goal.target_amount,
                    saved,
                    deadline: goal.deadline,
                    archivedAt: goal.archived_at,
                  },
                  REF_NOW,
                );
                const plan = savingsPlan(
                  {
                    targetAmount: goal.target_amount,
                    saved,
                    deadline: goal.deadline,
                    archivedAt: goal.archived_at,
                  },
                  REF_NOW,
                );
                const pct = Math.min(100, Math.round((saved / goal.target_amount) * 100));
                return (
                  <SpotlightCard key={goal.id} style={{ display: 'grid', gap: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontWeight: 700, fontSize: 18 }}>{goal.name}</span>
                      <span className="pill" style={{ background: 'var(--income-soft)', color: 'var(--income)' }}>
                        {status === 'completed' ? 'Cumplida' : `${pct}%`}
                      </span>
                    </div>
                    <div style={{ height: 10, borderRadius: 999, background: 'var(--surface-2)', overflow: 'hidden' }}>
                      <div
                        className="anim-progress"
                        style={{ width: `${pct}%`, height: '100%', borderRadius: 999, background: goal.color }}
                      />
                    </div>
                    <div className="tabular-nums" style={{ fontSize: 14, fontWeight: 600 }}>
                      {hidden
                        ? '•••••• de ••••••'
                        : `${formatCOP(saved)} de ${formatCOP(goal.target_amount)}`}
                    </div>
                    {plan ? (
                      <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                        Plan: {hidden ? '••••' : formatCOP(plan.daily)}/día ·{' '}
                        {hidden ? '••••' : formatCOP(plan.weekly)}/sem
                      </div>
                    ) : null}
                  </SpotlightCard>
                );
              })}
            </div>
          </div>
        ) : null}

        {/* 5. AJUSTES (solo visible si el usuario inició sesión, con su información real) */}
        {tab === 'settings' && session ? (
          <div className="card anim-fade-up" style={{ display: 'grid', gap: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h1 className="font-display" style={{ margin: 0, fontSize: 26 }}>
                Ajustes
              </h1>
              <button type="button" onClick={() => setTab('home')} className="btn btn-ghost">
                Volver a Inicio
              </button>
            </div>

            <div
              style={{
                background: 'var(--surface-2)',
                borderRadius: 16,
                padding: 16,
                display: 'flex',
                alignItems: 'center',
                gap: 14,
                flexWrap: 'wrap',
              }}
            >
              <div
                style={{
                  width: 46,
                  height: 46,
                  borderRadius: 23,
                  background: 'var(--primary-soft)',
                  color: 'var(--primary)',
                  display: 'grid',
                  placeItems: 'center',
                  fontWeight: 800,
                  fontSize: 16,
                }}
              >
                {userInitials(session.displayName)}
              </div>
              <div style={{ display: 'grid', gap: 2 }}>
                <div style={{ fontWeight: 700, fontSize: 16 }}>{session.displayName}</div>
                <div style={{ fontSize: 13, color: 'var(--ink-muted)' }}>
                  @{session.username}
                  {session.email ? ` · ${session.email}` : ''}
                </div>
              </div>
            </div>

            <div style={{ display: 'grid', gap: 10 }}>
              <div
                style={{
                  background: 'var(--surface-2)',
                  borderRadius: 14,
                  padding: 14,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 10,
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>Exportar datos (CSV)</div>
                  <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                    Descarga tus movimientos en formato compatible con Excel
                  </div>
                </div>
                <button type="button" onClick={handleExportCsv} className="btn btn-primary">
                  Descargar CSV ↓
                </button>
              </div>

              <div
                style={{
                  background: 'var(--surface-2)',
                  borderRadius: 14,
                  padding: 14,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 10,
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>Umbral de gasto hormiga</div>
                  <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                    Gastos menores a {formatCOP(antThreshold)}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  {[10000, 15000, 20000].map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setAntThreshold(val)}
                      className={antThreshold === val ? 'btn btn-primary' : 'btn btn-secondary'}
                      style={{ padding: '7px 10px', fontSize: 12 }}
                    >
                      {formatCOP(val)}
                    </button>
                  ))}
                </div>
              </div>

              <div
                style={{
                  background: 'var(--surface-2)',
                  borderRadius: 14,
                  padding: 14,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>Privacidad de saldos</div>
                  <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                    Oculta todos los montos en el panel
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setHidden((v) => !v)}
                  className="btn btn-secondary"
                >
                  {hidden ? 'Activado' : 'Desactivado'}
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  clearWebSession();
                  setTab('home');
                }}
                className="btn btn-secondary"
                style={{ justifySelf: 'start' }}
              >
                Cerrar sesión
              </button>
            </div>
          </div>
        ) : null}
      </main>

      {/* Quick-Add Modal (+) with real Numis Numeric Keypad */}
      {quickOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Anotar movimiento rápido"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 60,
            background: 'rgba(26, 20, 17, 0.52)',
            backdropFilter: 'blur(6px)',
            display: 'grid',
            placeItems: 'center',
            padding: 20,
          }}
        >
          <form
            onSubmit={handleQuickSave}
            className="card anim-scale-in"
            style={{
              width: '100%',
              maxWidth: 420,
              background: 'var(--surface)',
              display: 'grid',
              gap: 14,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 className="font-display" style={{ margin: 0, fontSize: 22 }}>
                Registro rápido
              </h2>
              <button
                type="button"
                onClick={() => setQuickOpen(false)}
                className="btn btn-ghost"
                style={{ padding: '6px 10px' }}
              >
                ✕
              </button>
            </div>

            <div style={{ display: 'flex', gap: 8 }}>
              {(['expense', 'income'] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setNewKind(k)}
                  className={newKind === k ? 'btn btn-primary' : 'btn btn-secondary'}
                  style={{ flex: 1 }}
                >
                  {k === 'expense' ? 'Gasto' : 'Ingreso'}
                </button>
              ))}
            </div>

            <div
              className="font-display tabular-nums"
              style={{
                textAlign: 'center',
                fontSize: 34,
                fontWeight: 600,
                padding: '10px 12px',
                borderRadius: 14,
                background: 'var(--surface-2)',
              }}
            >
              {formatCOP(Number(newDigits) || 0)}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <select
                className="input"
                value={newCategoryId}
                onChange={(e) => setNewCategoryId(e.target.value)}
              >
                {DEMO_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <select
                className="input"
                value={newPocketId}
                onChange={(e) => setNewPocketId(e.target.value)}
              >
                {DEMO_POCKETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <input
              className="input"
              placeholder="Nota opcional (ej. Almuerzo)"
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
            />

            <div className="keypad-grid">
              {KEYPAD_KEYS.map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => handlePadKey(k)}
                  className="keypad-btn tabular-nums"
                >
                  {k}
                </button>
              ))}
            </div>

            <button
              type="submit"
              disabled={(Number(newDigits) || 0) <= 0}
              className="btn btn-primary"
              style={{ padding: '14px 18px' }}
            >
              Guardar en libreta
            </button>
          </form>
        </div>
      ) : null}
    </div>
  );
}
