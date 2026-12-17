'use client';

import {
  buildReport,
  csvFileName,
  formatCOP,
  goalStatus,
  movementsToCsv,
  pocketBalances,
  savedByGoal,
  type Period,
} from '@numis/shared';
import Link from 'next/link';
import React, { useMemo, useState } from 'react';

import { useNumisData } from '@/components/web/useNumisData';
import { EyeIcon, NumisLogoMark, ThemeToggle } from '@/components/web/NumisBrand';

type SectionTab = 'overview' | 'movements' | 'goals' | 'categories';

export default function WebPanelPage() {
  // Real data with a web session (HU-70), the demo without one.
  const data = useNumisData();
  const { pockets, categories, goals, transactions, now: REF_NOW } = data;
  const [section, setSection] = useState<SectionTab>('overview');
  const [period, setPeriod] = useState<Period>('week');
  const [pocketFilter, setPocketFilter] = useState<string | undefined>(undefined);
  const [hidden, setHidden] = useState(false);

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'expense' | 'income'>('all');

  // Quick add web form
  const [newAmount, setNewAmount] = useState('');
  const [newNote, setNewNote] = useState('');
  const [newKind, setNewKind] = useState<'expense' | 'income'>('expense');
  const [newCategoryId, setNewCategoryId] = useState('');
  const [newPocketId, setNewPocketId] = useState('');

  const catById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const pocketById = useMemo(() => new Map(pockets.map((p) => [p.id, p])), [pockets]);
  const goalById = useMemo(() => new Map(goals.map((g) => [g.id, g])), [goals]);

  const balances = useMemo(
    () =>
      pocketBalances(
        pockets.map((p) => ({ ...p, include_in_total: true })),
        transactions,
      ),
    [pockets, transactions],
  );

  const totalBalance = useMemo(() => {
    let sum = 0;
    for (const p of pockets) {
      sum += balances.get(p.id) ?? 0;
    }
    return sum;
  }, [pockets, balances]);

  const report = useMemo(
    () =>
      buildReport(transactions, {
        period,
        date: REF_NOW,
        today: REF_NOW,
        pocketId: pocketFilter,
      }),
    [transactions, period, pocketFilter, REF_NOW],
  );

  const savedMap = useMemo(() => savedByGoal(transactions), [transactions]);

  const maxBar = useMemo(
    () => Math.max(1, ...report.bars.flatMap((b) => [b.income, b.expense])),
    [report.bars],
  );

  const filteredMovements = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
      if (pocketFilter && tx.pocket_id !== pocketFilter) return false;
      if (!q) return true;
      const cat = tx.category_id ? (catById.get(tx.category_id)?.name ?? '') : '';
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
        category: tx.category_id ? (catById.get(tx.category_id)?.name ?? null) : null,
        pocket: pocketById.get(tx.pocket_id)?.name ?? 'Bolsillo',
        to_pocket: tx.to_pocket_id ? (pocketById.get(tx.to_pocket_id)?.name ?? null) : null,
        goal: tx.goal_id ? (goalById.get(tx.goal_id)?.name ?? null) : null,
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

  // Categories of the kind chosen in the quick form; first ones selected until the user picks.
  const formCategories = categories.filter((c) => c.kind === newKind && c.archived_at === null);
  const formCategoryId = formCategories.some((c) => c.id === newCategoryId)
    ? newCategoryId
    : (formCategories[0]?.id ?? '');
  const formPocketId = pockets.some((p) => p.id === newPocketId)
    ? newPocketId
    : (pockets[0]?.id ?? '');

  const handleAddDemoMovement = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(newAmount.replaceAll(/\D/g, ''));
    if (!parsed || parsed <= 0 || !formPocketId) return;
    const saved = await data.addMovement({
      type: newKind,
      amount: parsed,
      pocketId: formPocketId,
      categoryId: formCategoryId || null,
      note: newNote.trim() || null,
    });
    if (!saved) return;
    setNewAmount('');
    setNewNote('');
  };

  const mask = (formatted: string) => (hidden ? '$ ••••••' : formatted);

  return (
    <div className="terracota-backdrop" style={{ paddingBottom: 64 }}>
      <div style={{ padding: '16px 24px 0' }}>
        <header className="n-material n-nav anim-fade-up">
          <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <NumisLogoMark size={36} />
            <div>
              <div style={{ fontWeight: 700, fontSize: 15 }}>Numis Web</div>
              <div style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
                {data.mode === 'live' && data.profile
                  ? `@${data.profile.username}`
                  : 'Panel de control'}
              </div>
            </div>
          </Link>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setHidden((v) => !v)}
              aria-label={hidden ? 'Mostrar saldos' : 'Ocultar saldos'}
              title={hidden ? 'Mostrar saldos' : 'Ocultar saldos'}
              className="n-btn n-btn-secondary n-btn-icon"
            >
              <EyeIcon hidden={hidden} size={17} />
            </button>
            <ThemeToggle />
            <button type="button" onClick={handleExportCsv} className="n-btn n-btn-primary">
              Exportar CSV
            </button>
            {data.mode === 'live' ? (
              <button
                type="button"
                onClick={() => void data.signOut()}
                className="n-btn n-btn-secondary"
              >
                Cerrar sesión
              </button>
            ) : null}
          </div>
        </header>
        {data.mode === 'demo' ? (
          <div
            className="n-card"
            role="status"
            style={{
              marginTop: 12,
              padding: '12px 16px',
              fontSize: 13,
              display: 'flex',
              gap: 12,
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
            }}
          >
            <span>Estás viendo datos de ejemplo. Lo que agregues aquí no se guarda.</span>
            <Link href="/login" className="n-btn n-btn-primary" style={{ padding: '8px 14px' }}>
              Entrar con mi cuenta
            </Link>
          </div>
        ) : null}
        {data.error ? (
          <div
            className="n-card"
            role="alert"
            style={{
              marginTop: 12,
              padding: '12px 16px',
              fontSize: 13,
              color: 'var(--danger)',
              fontWeight: 600,
            }}
          >
            {data.error}
          </div>
        ) : null}
      </div>

      <main className="container" style={{ paddingTop: 28 }}>
        <div className="panel-grid">
          {/* Sidebar */}
          <aside
            className="n-card anim-fade-up"
            style={{ ['--delay' as string]: '60ms', display: 'grid', gap: 10 }}
          >
            <div style={{ padding: '4px 8px 8px', borderBottom: '1px solid var(--border)' }}>
              <div style={{ fontSize: 12, color: 'var(--ink-muted)', fontWeight: 600 }}>
                Saldo total
              </div>
              <div
                className="n-display n-num"
                style={{ fontSize: 26, fontWeight: 600, marginTop: 2 }}
              >
                {mask(formatCOP(totalBalance))}
              </div>
            </div>

            {(
              [
                ['overview', 'Resumen y reportes'],
                ['movements', 'Movimientos'],
                ['goals', 'Metas y bolsillos'],
                ['categories', 'Categorías'],
              ] as const
            ).map(([key, label]) => {
              const active = section === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSection(key)}
                  className={active ? 'n-btn n-btn-primary' : 'n-btn n-btn-ghost'}
                  style={{ justifyContent: 'flex-start', width: '100%' }}
                >
                  {label}
                </button>
              );
            })}

            <div
              style={{
                marginTop: 8,
                padding: 12,
                borderRadius: 14,
                background: 'var(--surface-2)',
                fontSize: 12,
                color: 'var(--ink-muted)',
                lineHeight: 1.45,
              }}
            >
              Cálculos compartidos con la app móvil via <code>@numis/shared</code>.
            </div>
          </aside>

          {/* Main Workspace */}
          <section style={{ display: 'grid', gap: 20 }}>
            {section === 'overview' ? (
              <>
                <div
                  className="n-card anim-fade-up"
                  style={{
                    ['--delay' as string]: '100ms',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 12,
                  }}
                >
                  <div>
                    <h1 className="n-display" style={{ margin: 0, fontSize: 28 }}>
                      Panel de reportes
                    </h1>
                    <div style={{ fontSize: 13, color: 'var(--ink-muted)', marginTop: 2 }}>
                      {report.count} movimientos en el periodo seleccionado
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {(['day', 'week', 'month'] as const).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setPeriod(p)}
                        className={period === p ? 'n-btn n-btn-primary' : 'n-btn n-btn-secondary'}
                        style={{ padding: '9px 14px' }}
                      >
                        {p === 'day' ? 'Día' : p === 'week' ? 'Semana' : 'Mes'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* KPI cards */}
                <div className="stats-3">
                  <div className="n-card anim-fade-up" style={{ ['--delay' as string]: '140ms' }}>
                    <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--income)' }}>
                      Ingresos
                    </div>
                    <div
                      className="n-display n-num"
                      style={{
                        fontSize: 28,
                        fontWeight: 600,
                        color: 'var(--income)',
                        marginTop: 6,
                      }}
                    >
                      {hidden ? '••••••' : formatCOP(report.income, 'plus')}
                    </div>
                  </div>

                  <div className="n-card anim-fade-up" style={{ ['--delay' as string]: '190ms' }}>
                    <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--ink-muted)' }}>
                      Gastos
                    </div>
                    <div
                      className="n-display n-num"
                      style={{ fontSize: 28, fontWeight: 600, marginTop: 6 }}
                    >
                      {hidden ? '••••••' : formatCOP(report.expense, 'minus')}
                    </div>
                  </div>

                  <div className="n-card anim-fade-up" style={{ ['--delay' as string]: '240ms' }}>
                    <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--primary)' }}>
                      Promedio diario gastos
                    </div>
                    <div
                      className="n-display n-num"
                      style={{ fontSize: 28, fontWeight: 600, marginTop: 6 }}
                    >
                      {mask(formatCOP(report.dailyAverage.expense))}
                    </div>
                  </div>
                </div>

                {/* Charts */}
                <div className="charts-2">
                  <div
                    className="n-card anim-fade-up"
                    style={{ ['--delay' as string]: '280ms', display: 'grid', gap: 14 }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <span style={{ fontWeight: 700, fontSize: 15 }}>Ingresos vs Gastos</span>
                      <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                        Verde: ingresos · Terracota: gastos
                      </span>
                    </div>

                    <div
                      style={{
                        height: 190,
                        display: 'flex',
                        alignItems: 'flex-end',
                        gap: 10,
                        padding: '16px 12px 8px',
                        background: 'var(--surface-2)',
                        borderRadius: 16,
                      }}
                    >
                      {report.bars.slice(-10).map((bar, idx) => {
                        const incH =
                          bar.income > 0 ? Math.max(8, Math.round((bar.income / maxBar) * 100)) : 0;
                        const expH =
                          bar.expense > 0
                            ? Math.max(8, Math.round((bar.expense / maxBar) * 100))
                            : 0;
                        const label =
                          period === 'day'
                            ? `${bar.start.getHours()}h`
                            : `${bar.start.getDate()}/${bar.start.getMonth() + 1}`;
                        return (
                          <div
                            key={idx}
                            style={{
                              flex: 1,
                              height: '100%',
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                              justifyContent: 'flex-end',
                              gap: 6,
                            }}
                          >
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'flex-end',
                                gap: 4,
                                height: '100%',
                              }}
                            >
                              {incH > 0 ? (
                                <div
                                  className="anim-bar"
                                  style={{
                                    ['--delay' as string]: `${100 + idx * 45}ms`,
                                    width: 10,
                                    height: `${incH}%`,
                                    borderRadius: 6,
                                    background: 'var(--income)',
                                  }}
                                />
                              ) : null}
                              {expH > 0 ? (
                                <div
                                  className="anim-bar"
                                  style={{
                                    ['--delay' as string]: `${130 + idx * 45}ms`,
                                    width: 10,
                                    height: `${expH}%`,
                                    borderRadius: 6,
                                    background: 'var(--primary)',
                                  }}
                                />
                              ) : null}
                            </div>
                            <span style={{ fontSize: 11, color: 'var(--ink-muted)' }}>{label}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div
                    className="n-card anim-fade-up"
                    style={{ ['--delay' as string]: '320ms', display: 'grid', gap: 12 }}
                  >
                    <span style={{ fontWeight: 700, fontSize: 15 }}>Gastos por categoría</span>
                    {report.byCategory.length === 0 ? (
                      <div style={{ fontSize: 13, color: 'var(--ink-muted)' }}>
                        No hay gastos en este periodo.
                      </div>
                    ) : (
                      <div style={{ display: 'grid', gap: 12 }}>
                        {report.byCategory.map((slice, idx) => {
                          const cat = slice.categoryId ? catById.get(slice.categoryId) : undefined;
                          return (
                            <div key={slice.categoryId ?? idx} style={{ display: 'grid', gap: 6 }}>
                              <div
                                style={{
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  fontSize: 13,
                                }}
                              >
                                <span style={{ fontWeight: 600 }}>{cat?.name ?? 'Otros'}</span>
                                <span
                                  className="n-num"
                                  style={{ color: 'var(--ink-muted)' }}
                                >
                                  {slice.percent}% · {mask(formatCOP(slice.amount))}
                                </span>
                              </div>
                              <div
                                style={{
                                  height: 8,
                                  borderRadius: 999,
                                  background: 'var(--surface-2)',
                                  overflow: 'hidden',
                                }}
                              >
                                <div
                                  className="anim-progress"
                                  style={{
                                    width: `${Math.max(4, slice.percent)}%`,
                                    height: '100%',
                                    borderRadius: 999,
                                    background: cat?.color ?? 'var(--primary)',
                                  }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </>
            ) : null}

            {section === 'movements' ? (
              <div style={{ display: 'grid', gap: 18 }}>
                <form
                  onSubmit={handleAddDemoMovement}
                  className="n-card anim-fade-up"
                  style={{ display: 'grid', gap: 12 }}
                >
                  <div style={{ fontWeight: 700, fontSize: 16 }}>
                    Anotar movimiento (vista previa)
                  </div>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                      gap: 10,
                    }}
                  >
                    <select
                      className="input"
                      value={newKind}
                      onChange={(e) => setNewKind(e.target.value as 'expense' | 'income')}
                    >
                      <option value="expense">Gasto</option>
                      <option value="income">Ingreso</option>
                    </select>
                    <input
                      className="input"
                      placeholder="Monto en COP (ej. 25000)"
                      value={newAmount}
                      onChange={(e) => setNewAmount(e.target.value)}
                    />
                    <select
                      className="input"
                      value={formCategoryId}
                      onChange={(e) => setNewCategoryId(e.target.value)}
                    >
                      {formCategories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    <select
                      className="input"
                      value={formPocketId}
                      onChange={(e) => setNewPocketId(e.target.value)}
                    >
                      {pockets.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                    <input
                      className="input"
                      placeholder="Nota opcional"
                      value={newNote}
                      onChange={(e) => setNewNote(e.target.value)}
                    />
                    <button type="submit" className="n-btn n-btn-primary">
                      Agregar
                    </button>
                  </div>
                </form>

                <div className="n-card anim-fade-up" style={{ display: 'grid', gap: 14 }}>
                  <div
                    style={{
                      display: 'flex',
                      gap: 10,
                      flexWrap: 'wrap',
                      justifyContent: 'space-between',
                    }}
                  >
                    <input
                      className="input"
                      style={{ maxWidth: 280 }}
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
                          className={typeFilter === t ? 'n-btn n-btn-primary' : 'n-btn n-btn-secondary'}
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
                      const sign =
                        tx.type === 'income' ? 'plus' : tx.type === 'expense' ? 'minus' : 'none';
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
                            className="n-num"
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
              </div>
            ) : null}

            {section === 'goals' ? (
              <div style={{ display: 'grid', gap: 18 }}>
                <div className="n-card anim-fade-up" style={{ display: 'grid', gap: 14 }}>
                  <h2 className="n-display" style={{ margin: 0, fontSize: 22 }}>
                    Metas de ahorro
                  </h2>
                  <div style={{ display: 'grid', gap: 12 }}>
                    {goals.map((goal) => {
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
                      const pct = Math.min(100, Math.round((saved / goal.target_amount) * 100));
                      return (
                        <div
                          key={goal.id}
                          style={{
                            background: 'var(--surface-2)',
                            borderRadius: 16,
                            padding: 16,
                            display: 'grid',
                            gap: 8,
                          }}
                        >
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                            }}
                          >
                            <span style={{ fontWeight: 700 }}>{goal.name}</span>
                            <span
                              className="pill"
                              style={{ background: 'var(--income-soft)', color: 'var(--income)' }}
                            >
                              {status === 'completed' ? 'Cumplida' : `${pct}%`}
                            </span>
                          </div>
                          <div
                            style={{
                              height: 10,
                              borderRadius: 999,
                              background: 'var(--border)',
                              overflow: 'hidden',
                            }}
                          >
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
                          <div
                            className="n-num"
                            style={{ fontSize: 13, color: 'var(--ink-muted)' }}
                          >
                            {hidden
                              ? '•••••• de ••••••'
                              : `${formatCOP(saved)} de ${formatCOP(goal.target_amount)}`}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="n-card anim-fade-up" style={{ display: 'grid', gap: 14 }}>
                  <h2 className="n-display" style={{ margin: 0, fontSize: 22 }}>
                    Bolsillos
                  </h2>
                  <div className="stats-3">
                    {pockets.map((p) => {
                      const bal = balances.get(p.id) ?? 0;
                      const active = pocketFilter === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setPocketFilter(active ? undefined : p.id)}
                          className="n-card"
                          style={{
                            textAlign: 'left',
                            cursor: 'pointer',
                            borderColor: active ? 'var(--primary)' : 'var(--border)',
                          }}
                        >
                          <div style={{ fontSize: 12, color: 'var(--ink-muted)', fontWeight: 600 }}>
                            {p.kind.toUpperCase()}
                          </div>
                          <div style={{ fontWeight: 700, fontSize: 16, marginTop: 4 }}>
                            {p.name}
                          </div>
                          <div
                            className="n-display n-num"
                            style={{ fontSize: 22, marginTop: 8 }}
                          >
                            {mask(formatCOP(bal))}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : null}

            {section === 'categories' ? (
              <div className="n-card anim-fade-up" style={{ display: 'grid', gap: 14 }}>
                <h2 className="n-display" style={{ margin: 0, fontSize: 22 }}>
                  Categorías configuradas
                </h2>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                    gap: 12,
                  }}
                >
                  {categories.map((c) => (
                    <div
                      key={c.id}
                      style={{
                        background: 'var(--surface-2)',
                        borderRadius: 16,
                        padding: 14,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700 }}>{c.name}</div>
                        <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                          {c.kind === 'income' ? 'Ingreso' : 'Gasto'}
                        </div>
                      </div>
                      <span
                        style={{
                          width: 14,
                          height: 14,
                          borderRadius: 7,
                          background: c.color,
                        }}
                      />
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </section>
        </div>
      </main>
    </div>
  );
}
