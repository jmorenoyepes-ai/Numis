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
import React, { useMemo, useState } from 'react';

import {
  DEMO_CATEGORIES,
  DEMO_GOALS,
  DEMO_POCKETS,
  DEMO_TRANSACTIONS,
  DEMO_USER_ID,
} from '@/components/web/demoData';
import {
  BorderBeamOverlay,
  NumberTicker,
  SpotlightCard,
  TiltGlareCard,
} from '@/components/web/MotionPrimitives';
import { NumisLogoMark, ThemeToggle } from '@/components/web/NumisBrand';

type SectionTab = 'overview' | 'movements' | 'goals' | 'categories';

const REF_NOW = new Date('2026-12-17T12:00:00.000Z');
const KEYPAD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0', '⌫'] as const;

export default function WebPanelPage() {
  const [section, setSection] = useState<SectionTab>('overview');
  const [period, setPeriod] = useState<Period>('week');
  const [pocketFilter, setPocketFilter] = useState<string | undefined>(undefined);
  const [hidden, setHidden] = useState(false);

  const [transactions, setTransactions] = useState<Transaction[]>(DEMO_TRANSACTIONS);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'expense' | 'income'>('all');

  // Interactive chart hover states
  const [hoveredBarIdx, setHoveredBarIdx] = useState<number | null>(null);
  const [hoveredSliceIdx, setHoveredSliceIdx] = useState<number | null>(null);

  // Quick-add modal with Numis numeric keypad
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
    for (const p of DEMO_POCKETS) {
      sum += balances.get(p.id) ?? 0;
    }
    return sum;
  }, [balances]);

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

  // Donut SVG geometry
  const donutR = 54;
  const donutCirc = 2 * Math.PI * donutR;
  const activeSlice =
    hoveredSliceIdx !== null ? report.byCategory[hoveredSliceIdx] : undefined;

  return (
    <div className="terracota-backdrop dot-grid-bg" style={{ paddingBottom: 88 }}>
      {/* Top glass command bar */}
      <div style={{ padding: '16px 24px 0', position: 'relative', zIndex: 30 }}>
        <header className="nav-sticky anim-fade-up">
          <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <NumisLogoMark size={36} />
            <div>
              <div style={{ fontWeight: 700, fontSize: 15 }}>Numis Cockpit</div>
              <div style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
                {pocketFilter
                  ? `Filtrado: ${pocketById.get(pocketFilter)?.name ?? 'Bolsillo'}`
                  : 'Todos los bolsillos'}
              </div>
            </div>
          </Link>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setQuickOpen(true)}
              className="btn btn-primary"
              style={{ padding: '10px 16px' }}
            >
              + Anotar rápido
            </button>
            <button
              type="button"
              onClick={() => setHidden((v) => !v)}
              className="btn btn-secondary"
              style={{ padding: '10px 14px' }}
            >
              {hidden ? 'Mostrar saldos' : 'Ojito'}
            </button>
            <ThemeToggle />
            <button
              type="button"
              onClick={handleExportCsv}
              className="btn btn-secondary"
              style={{ padding: '10px 14px' }}
            >
              CSV ↓
            </button>
          </div>
        </header>
      </div>

      <main className="container" style={{ paddingTop: 28, position: 'relative', zIndex: 1, display: 'grid', gap: 24 }}>
        {/* 1. Hero Balance + 3D TiltGlare Pocket Cards */}
        <section
          className="anim-fade-up"
          style={{ ['--delay' as string]: '40ms', display: 'grid', gap: 16 }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
              flexWrap: 'wrap',
              gap: 16,
            }}
          >
            <div>
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--primary)' }}>
                PATRIMONIO ACTIVO EN COP
              </div>
              <div
                className="font-display tabular-nums"
                style={{ fontSize: 'clamp(2.2rem, 4vw, 3.3rem)', fontWeight: 600, letterSpacing: '-0.03em' }}
              >
                {hidden ? '$ ••••••' : <NumberTicker value={totalBalance} prefix="$ " formatCop durationMs={600} />}
              </div>
            </div>

            {/* Morphing Pill Dock */}
            <div
              style={{
                display: 'flex',
                gap: 6,
                padding: 6,
                borderRadius: 18,
                background: 'var(--surface)',
                border: '1px solid var(--border)',
                boxShadow: 'var(--shadow-card)',
                flexWrap: 'wrap',
              }}
            >
              {(
                [
                  ['overview', 'Reportes'],
                  ['movements', 'Libreta'],
                  ['goals', 'Metas'],
                  ['categories', 'Categorías'],
                ] as const
              ).map(([key, label]) => {
                const active = section === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSection(key)}
                    className="btn"
                    style={{
                      padding: '9px 15px',
                      borderRadius: 12,
                      background: active ? 'var(--primary)' : 'transparent',
                      color: active ? 'var(--on-primary)' : 'var(--ink-muted)',
                      boxShadow: active ? '0 6px 16px -6px rgba(181, 86, 47, 0.55)' : 'none',
                      transition: 'all 220ms cubic-bezier(0.34, 1.56, 0.64, 1)',
                    }}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3D TiltGlare Pocket Cards */}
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
                    padding: '18px 20px',
                    borderColor: active ? 'var(--primary)' : 'var(--border)',
                    background: active ? 'var(--primary-soft)' : 'var(--surface)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--ink-muted)' }}>
                      {p.kind === 'digital_wallet'
                        ? 'BILLETERA DIGITAL'
                        : p.kind === 'cash'
                          ? 'EFECTIVO'
                          : 'CUENTA BANCARIA'}
                    </span>
                    <span
                      style={{
                        width: 10,
                        height: 10,
                        borderRadius: 5,
                        background: p.color,
                      }}
                    />
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 17, marginTop: 6 }}>{p.name}</div>
                  <div
                    className="font-display tabular-nums"
                    style={{ fontSize: 26, fontWeight: 600, marginTop: 6 }}
                  >
                    {mask(formatCOP(bal))}
                  </div>
                  <div style={{ fontSize: 11, color: active ? 'var(--primary)' : 'var(--ink-muted)', marginTop: 4 }}>
                    {active ? 'Filtro activo · clic para ver todos' : 'Clic para filtrar este bolsillo'}
                  </div>
                </TiltGlareCard>
              );
            })}
          </div>
        </section>

        {/* 2. Section Views */}
        {section === 'overview' ? (
          <div style={{ display: 'grid', gap: 20 }}>
            {/* Period + KPIs */}
            <div className="stats-3">
              <SpotlightCard glowColor="rgba(91, 107, 58, 0.22)">
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--income)' }}>
                  INGRESOS ({period === 'day' ? 'HOY' : period === 'week' ? 'SEMANA' : 'MES'})
                </div>
                <div
                  className="font-display tabular-nums"
                  style={{ fontSize: 30, fontWeight: 600, color: 'var(--income)', marginTop: 6 }}
                >
                  {hidden ? '••••••' : <NumberTicker value={report.income} prefix="+$ " formatCop />}
                </div>
              </SpotlightCard>

              <SpotlightCard>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--ink-muted)' }}>
                  GASTOS ({period === 'day' ? 'HOY' : period === 'week' ? 'SEMANA' : 'MES'})
                </div>
                <div className="font-display tabular-nums" style={{ fontSize: 30, fontWeight: 600, marginTop: 6 }}>
                  {hidden ? '••••••' : <NumberTicker value={report.expense} prefix="−$ " formatCop />}
                </div>
              </SpotlightCard>

              <SpotlightCard>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--primary)' }}>
                    PROMEDIO DIARIO
                  </span>
                  <div style={{ display: 'flex', gap: 4 }}>
                    {(['day', 'week', 'month'] as const).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setPeriod(p)}
                        className="pill"
                        style={{
                          cursor: 'pointer',
                          border: '1px solid var(--border)',
                          background: period === p ? 'var(--primary)' : 'var(--surface-2)',
                          color: period === p ? 'var(--on-primary)' : 'var(--ink-muted)',
                          padding: '3px 9px',
                          fontSize: 11,
                        }}
                      >
                        {p === 'day' ? 'D' : p === 'week' ? 'S' : 'M'}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="font-display tabular-nums" style={{ fontSize: 30, fontWeight: 600, marginTop: 6 }}>
                  {hidden ? '$ ••••••' : <NumberTicker value={report.dailyAverage.expense} prefix="$ " formatCop />}
                </div>
              </SpotlightCard>
            </div>

            {/* Interactive Scrubbable Bar Chart + Interactive Radial Donut */}
            <div className="charts-2">
              <div className="card" style={{ position: 'relative', display: 'grid', gap: 14 }}>
                <BorderBeamOverlay />
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 16 }}>Flujo interactivo de caja</div>
                    <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                      Pasa el cursor sobre cualquier día para inspeccionar el detalle
                    </div>
                  </div>
                  {hoveredBarIdx !== null && visibleBars[hoveredBarIdx] ? (
                    <div
                      className="pill"
                      style={{
                        background: 'var(--surface-2)',
                        border: '1px solid var(--primary)',
                        color: 'var(--ink)',
                      }}
                    >
                      <span className="tabular-nums">
                        {visibleBars[hoveredBarIdx].start.getDate()}/
                        {visibleBars[hoveredBarIdx].start.getMonth() + 1}:{' '}
                        <strong style={{ color: 'var(--income)' }}>
                          {hidden ? '••••' : formatCOP(visibleBars[hoveredBarIdx].income, 'plus')}
                        </strong>{' '}
                        ·{' '}
                        <strong>
                          {hidden ? '••••' : formatCOP(visibleBars[hoveredBarIdx].expense, 'minus')}
                        </strong>
                      </span>
                    </div>
                  ) : null}
                </div>

                <div
                  style={{
                    height: 210,
                    display: 'flex',
                    alignItems: 'flex-end',
                    gap: 10,
                    padding: '18px 14px 10px',
                    background: 'var(--surface-2)',
                    borderRadius: 18,
                  }}
                >
                  {visibleBars.map((bar, idx) => {
                    const incH = bar.income > 0 ? Math.max(10, Math.round((bar.income / maxBar) * 100)) : 0;
                    const expH = bar.expense > 0 ? Math.max(10, Math.round((bar.expense / maxBar) * 100)) : 0;
                    const isHovered = hoveredBarIdx === idx;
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
                          opacity: hoveredBarIdx !== null && !isHovered ? 0.45 : 1,
                          transition: 'opacity 160ms ease',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: '100%' }}>
                          {incH > 0 ? (
                            <div
                              className="anim-bar"
                              style={{
                                ['--delay' as string]: `${idx * 40}ms`,
                                width: 12,
                                height: `${incH}%`,
                                borderRadius: 6,
                                background: 'var(--income)',
                                transform: isHovered ? 'scaleY(1.04)' : undefined,
                              }}
                            />
                          ) : null}
                          {expH > 0 ? (
                            <div
                              className="anim-bar"
                              style={{
                                ['--delay' as string]: `${40 + idx * 40}ms`,
                                width: 12,
                                height: `${expH}%`,
                                borderRadius: 6,
                                background: 'var(--primary)',
                                transform: isHovered ? 'scaleY(1.04)' : undefined,
                              }}
                            />
                          ) : null}
                        </div>
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: isHovered ? 700 : 500,
                            color: isHovered ? 'var(--primary)' : 'var(--ink-muted)',
                          }}
                        >
                          {label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Interactive SVG Donut Breakdown */}
              <SpotlightCard style={{ display: 'grid', gap: 14 }}>
                <div style={{ fontWeight: 700, fontSize: 16 }}>Distribución por categoría</div>
                {report.byCategory.length === 0 ? (
                  <div style={{ fontSize: 13, color: 'var(--ink-muted)' }}>
                    No hay gastos en este periodo.
                  </div>
                ) : (
                  <>
                    <div style={{ display: 'flex', justifyContent: 'center', position: 'relative' }}>
                      <svg width={150} height={150} viewBox="0 0 150 150">
                        <circle
                          cx="75"
                          cy="75"
                          r={donutR}
                          fill="none"
                          stroke="var(--surface-2)"
                          strokeWidth="16"
                        />
                        {(() => {
                          let offset = 0;
                          return report.byCategory.map((slice, idx) => {
                            const dash = (slice.percent / 100) * donutCirc;
                            const cat = slice.categoryId ? catById.get(slice.categoryId) : undefined;
                            const isHot = hoveredSliceIdx === idx;
                            const node = (
                              <circle
                                key={slice.categoryId ?? idx}
                                cx="75"
                                cy="75"
                                r={donutR}
                                fill="none"
                                stroke={cat?.color ?? 'var(--primary)'}
                                strokeWidth={isHot ? 20 : 16}
                                strokeDasharray={`${dash} ${donutCirc - dash}`}
                                strokeDashoffset={-offset}
                                transform="rotate(-90 75 75)"
                                style={{
                                  transition: 'stroke-width 180ms ease, opacity 180ms ease',
                                  opacity: hoveredSliceIdx !== null && !isHot ? 0.45 : 1,
                                  cursor: 'pointer',
                                }}
                                onMouseEnter={() => setHoveredSliceIdx(idx)}
                                onMouseLeave={() => setHoveredSliceIdx(null)}
                              />
                            );
                            offset += dash;
                            return node;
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

                    <div style={{ display: 'grid', gap: 8 }}>
                      {report.byCategory.map((slice, idx) => {
                        const cat = slice.categoryId ? catById.get(slice.categoryId) : undefined;
                        return (
                          <div
                            key={slice.categoryId ?? idx}
                            onMouseEnter={() => setHoveredSliceIdx(idx)}
                            onMouseLeave={() => setHoveredSliceIdx(null)}
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              fontSize: 13,
                              padding: '4px 8px',
                              borderRadius: 10,
                              background: hoveredSliceIdx === idx ? 'var(--surface-2)' : 'transparent',
                              cursor: 'pointer',
                            }}
                          >
                            <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
                              <span
                                style={{
                                  width: 9,
                                  height: 9,
                                  borderRadius: 5,
                                  background: cat?.color ?? 'var(--primary)',
                                }}
                              />
                              {cat?.name ?? 'Otros'}
                            </span>
                            <span className="tabular-nums" style={{ color: 'var(--ink-muted)' }}>
                              {slice.percent}% · {mask(formatCOP(slice.amount))}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}
              </SpotlightCard>
            </div>
          </div>
        ) : null}

        {section === 'movements' ? (
          <div className="ledger-tape" style={{ padding: '22px 24px 30px', display: 'grid', gap: 16 }}>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center' }}>
              <input
                className="input"
                style={{ maxWidth: 320 }}
                placeholder="Buscar por nota, categoría o bolsillo..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <div style={{ display: 'flex', gap: 8 }}>
                {(['all', 'expense', 'income'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTypeFilter(t)}
                    className={typeFilter === t ? 'btn btn-primary' : 'btn btn-secondary'}
                    style={{ padding: '8px 14px' }}
                  >
                    {t === 'all' ? 'Todos' : t === 'expense' ? 'Gastos' : 'Ingresos'}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'grid', gap: 10 }}>
              {filteredMovements.map((tx) => {
                const cat = tx.category_id ? catById.get(tx.category_id)?.name : undefined;
                const pocket = pocketById.get(tx.pocket_id)?.name ?? 'Bolsillo';
                const sign = tx.type === 'income' ? 'plus' : tx.type === 'expense' ? 'minus' : 'none';
                return (
                  <div
                    key={tx.id}
                    className="spotlight-card"
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '14px 16px',
                      borderRadius: 16,
                      background: 'var(--surface-2)',
                      border: '1px solid var(--border)',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 15 }}>
                        {tx.note || cat || 'Movimiento'}
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 2 }}>
                        {cat ? `${cat} · ` : ''}
                        {pocket} · {tx.occurred_at.slice(0, 10)}
                      </div>
                    </div>
                    <div
                      className="font-display tabular-nums"
                      style={{
                        fontWeight: 600,
                        fontSize: 18,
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

        {section === 'goals' ? (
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
                <SpotlightCard key={goal.id} style={{ display: 'grid', gap: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--primary)' }}>
                        META DE AHORRO
                      </div>
                      <h3 className="font-display" style={{ margin: '2px 0 0', fontSize: 24 }}>
                        {goal.name}
                      </h3>
                    </div>
                    <span className="pill" style={{ background: 'var(--income-soft)', color: 'var(--income)' }}>
                      {status === 'completed' ? 'Cumplida' : `${pct}%`}
                    </span>
                  </div>

                  <div style={{ height: 10, borderRadius: 999, background: 'var(--surface-2)', overflow: 'hidden' }}>
                    <div
                      className="anim-progress"
                      style={{
                        width: `${pct}%`,
                        height: '100%',
                        borderRadius: 999,
                        background: goal.color,
                      }}
                    />
                  </div>

                  <div className="tabular-nums" style={{ fontSize: 14, fontWeight: 600 }}>
                    {hidden
                      ? '•••••• de ••••••'
                      : `${formatCOP(saved)} de ${formatCOP(goal.target_amount)}`}
                  </div>

                  {plan ? (
                    <div
                      style={{
                        background: 'var(--surface-2)',
                        borderRadius: 14,
                        padding: 12,
                        fontSize: 12,
                        color: 'var(--ink-muted)',
                      }}
                    >
                      Plan sugerido ({plan.daysLeft} días):{' '}
                      <strong className="tabular-nums" style={{ color: 'var(--ink)' }}>
                        {hidden ? '••••' : formatCOP(plan.daily)}/día
                      </strong>{' '}
                      ·{' '}
                      <strong className="tabular-nums" style={{ color: 'var(--ink)' }}>
                        {hidden ? '••••' : formatCOP(plan.weekly)}/sem
                      </strong>
                    </div>
                  ) : null}
                </SpotlightCard>
              );
            })}
          </div>
        ) : null}

        {section === 'categories' ? (
          <div className="stats-3">
            {DEMO_CATEGORIES.map((c) => (
              <SpotlightCard key={c.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--ink-muted)' }}>
                    {c.kind === 'income' ? 'INGRESO' : 'GASTO'}
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 18, marginTop: 4 }}>{c.name}</div>
                </div>
                <span
                  style={{
                    width: 18,
                    height: 18,
                    borderRadius: 9,
                    background: c.color,
                  }}
                />
              </SpotlightCard>
            ))}
          </div>
        ) : null}
      </main>

      {/* Quick-Add Modal with real Numis Numeric Keypad */}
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
