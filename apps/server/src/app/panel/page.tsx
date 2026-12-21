'use client';

import {
  buildReport,
  csvFileName,
  formatCOP,
  movementsToCsv,
  pocketBalances,
  savedByGoal,
  type Period,
  type Transaction,
} from '@numis/shared';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import React, { useEffect, useMemo, useState } from 'react';

import { useNumisData } from '@/components/web/useNumisData';
import { NumisLogoMark, ThemeToggle } from '@/components/web/NumisBrand';
import { WebAssistantSection } from '@/components/web/WebAssistantSection';
import { WebCategoriesSection } from '@/components/web/WebCategoriesSection';
import { WebGoalsPocketsSection } from '@/components/web/WebGoalsPocketsSection';
import { WebReportsSection } from '@/components/web/WebReportsSection';

type SectionTab =
  'overview' | 'movements' | 'reports' | 'goals' | 'categories' | 'assistant' | 'account';

export default function WebPanelPage() {
  const router = useRouter();
  const data = useNumisData();

  useEffect(() => {
    if (data.mode === 'demo') {
      router.replace('/login');
    }
  }, [data.mode, router]);

  const { pockets, categories, goals, transactions, now: REF_NOW } = data;
  const [section, setSection] = useState<SectionTab>('overview');
  const [period, setPeriod] = useState<Period>('week');
  const [pocketFilter, setPocketFilter] = useState<string | undefined>(undefined);
  const [hidden, setHidden] = useState(false);

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'expense' | 'income' | 'transfer'>('all');

  // Quick add / edit web form
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [newAmount, setNewAmount] = useState('');
  const [newNote, setNewNote] = useState('');
  const [newKind, setNewKind] = useState<'expense' | 'income' | 'transfer'>('expense');
  const [newCategoryId, setNewCategoryId] = useState('');
  const [newPocketId, setNewPocketId] = useState('');
  const [newToPocketId, setNewToPocketId] = useState('');

  // Account password form
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [accountMsg, setAccountMsg] = useState<string | null>(null);
  const [accountErr, setAccountErr] = useState<string | null>(null);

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

  const donutSegments = useMemo(() => {
    const top = report.byCategory.slice(0, 5);
    return top.reduce<
      {
        key: string;
        name: string;
        percent: number;
        amount: number;
        color: string;
        dashOffset: number;
      }[]
    >((acc, slice, idx) => {
      const prevOffset = idx === 0 ? 25 : acc[idx - 1]!.dashOffset - acc[idx - 1]!.percent;
      const cat = slice.categoryId ? catById.get(slice.categoryId) : undefined;
      acc.push({
        key: slice.categoryId ?? 'otros',
        name: cat?.name ?? 'Otros',
        percent: slice.percent,
        amount: slice.amount,
        color: cat?.color ?? 'var(--primary)',
        dashOffset: prevOffset,
      });
      return acc;
    }, []);
  }, [report.byCategory, catById]);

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

  const groupedMovements = useMemo(() => {
    const todayIso = REF_NOW.toISOString().slice(0, 10);
    const yest = new Date(REF_NOW);
    yest.setDate(yest.getDate() - 1);
    const yestIso = yest.toISOString().slice(0, 10);

    const groups = new Map<string, { label: string; net: number; items: Transaction[] }>();
    for (const tx of filteredMovements) {
      const day = tx.occurred_at.slice(0, 10);
      let group = groups.get(day);
      if (!group) {
        const label = day === todayIso ? 'Hoy' : day === yestIso ? 'Ayer' : day;
        group = { label, net: 0, items: [] };
        groups.set(day, group);
      }
      group.items.push(tx);
      if (tx.type === 'income') group.net += tx.amount;
      else if (tx.type === 'expense') group.net -= tx.amount;
    }
    return Array.from(groups.entries());
  }, [filteredMovements, REF_NOW]);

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
  const formCategories =
    newKind === 'transfer'
      ? []
      : categories.filter((c) => c.kind === newKind && c.archived_at === null);
  const formCategoryId = formCategories.some((c) => c.id === newCategoryId)
    ? newCategoryId
    : (formCategories[0]?.id ?? '');
  const formPocketId = pockets.some((p) => p.id === newPocketId)
    ? newPocketId
    : (pockets[0]?.id ?? '');
  const formToPocketId = pockets.some((p) => p.id === newToPocketId && p.id !== formPocketId)
    ? newToPocketId
    : (pockets.find((p) => p.id !== formPocketId)?.id ?? '');

  const handleSaveMovement = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(newAmount.replaceAll(/\D/g, ''));
    if (!parsed || parsed <= 0 || !formPocketId) return;
    if (newKind === 'transfer' && (!formToPocketId || formToPocketId === formPocketId)) return;

    const ok = editingTx
      ? await data.updateMovement({
          ...editingTx,
          type: newKind,
          amount: parsed,
          pocket_id: formPocketId,
          to_pocket_id: newKind === 'transfer' ? formToPocketId : null,
          category_id: newKind === 'transfer' ? null : formCategoryId || null,
          note: newNote.trim() || null,
        })
      : await data.addMovement({
          type: newKind,
          amount: parsed,
          pocketId: formPocketId,
          toPocketId: newKind === 'transfer' ? formToPocketId : null,
          categoryId: newKind === 'transfer' ? null : formCategoryId || null,
          note: newNote.trim() || null,
        });
    if (!ok) return;
    setEditingTx(null);
    setNewAmount('');
    setNewNote('');
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setAccountMsg(null);
    setAccountErr(null);
    if (!currentPassword || !newPassword) {
      setAccountErr('Completa tu contraseña actual y la nueva.');
      return;
    }
    try {
      const response = await fetch('/api/v1/me/password', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        setAccountErr(body?.error?.message ?? 'No se pudo cambiar la contraseña.');
        return;
      }
      setCurrentPassword('');
      setNewPassword('');
      setAccountMsg('Listo, tu contraseña quedó actualizada.');
    } catch {
      setAccountErr('Sin conexión. Intenta de nuevo.');
    }
  };

  const mask = (formatted: string) => (hidden ? '$ ••••••' : formatted);

  if (data.mode !== 'live') {
    return (
      <div
        className="terracota-backdrop"
        style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24 }}
      >
        <div
          className="card"
          style={{ padding: 28, textAlign: 'center', display: 'grid', gap: 12 }}
        >
          <div className="font-display" style={{ fontSize: 20 }}>
            {data.mode === 'loading' ? 'Abriendo tu cuenta…' : 'Necesitas iniciar sesión'}
          </div>
          <Link href="/login" className="btn btn-primary">
            Ir a iniciar sesión
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="terracota-backdrop" style={{ paddingBottom: 64 }}>
      <main className="container" style={{ paddingTop: 24, display: 'grid', gap: 16 }}>
        {data.error ? (
          <div
            className="card"
            role="alert"
            style={{
              padding: '12px 16px',
              fontSize: 13,
              color: 'var(--danger)',
              fontWeight: 500,
            }}
          >
            {data.error}
          </div>
        ) : null}

        <div className="workspace-shell">
          {/* Workspace Rail */}
          <aside
            className="card anim-fade-up workspace-rail"
            style={{ ['--delay' as string]: '40ms', display: 'grid', gap: 14, padding: 18 }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
              }}
            >
              <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <NumisLogoMark size={32} />
                <div>
                  <div style={{ fontWeight: 600, fontSize: 15 }}>Numis</div>
                  <div style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
                    {data.mode === 'live' && data.profile
                      ? `@${data.profile.username}`
                      : 'Datos de ejemplo'}
                  </div>
                </div>
              </Link>
              <ThemeToggle />
            </div>

            <div
              style={{
                padding: '12px 10px',
                borderTop: '1px solid var(--border)',
                borderBottom: '1px solid var(--border)',
              }}
            >
              <div style={{ fontSize: 12, color: 'var(--ink-muted)', fontWeight: 500 }}>
                Saldo total
              </div>
              <div className="font-display tabular-nums" style={{ fontSize: 24, marginTop: 2 }}>
                {mask(formatCOP(totalBalance))}
              </div>
            </div>

            <nav
              className="rail-nav"
              aria-label="Secciones del panel"
              style={{ display: 'grid', gap: 6 }}
            >
              {(
                [
                  ['overview', 'Resumen'],
                  ['movements', 'Movimientos'],
                  ['reports', 'Reportes'],
                  ['goals', 'Metas y bolsillos'],
                  ['categories', 'Categorías'],
                  ['assistant', 'Pregúntale a Numis'],
                  ['account', 'Cuenta'],
                ] as const
              ).map(([key, label]) => {
                const active = section === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSection(key)}
                    aria-current={active ? 'page' : undefined}
                    className={active ? 'btn btn-primary' : 'btn btn-ghost'}
                    style={{ justifyContent: 'flex-start', width: '100%' }}
                  >
                    {label}
                  </button>
                );
              })}
            </nav>

            <div
              className="rail-tools"
              style={{
                borderTop: '1px solid var(--border)',
                paddingTop: 12,
                display: 'grid',
                gap: 8,
              }}
            >
              <button
                type="button"
                onClick={() => setHidden((v) => !v)}
                className="btn btn-secondary"
                style={{
                  width: '100%',
                  justifyContent: 'flex-start',
                  padding: '9px 12px',
                  fontSize: 13,
                }}
              >
                {hidden ? 'Mostrar saldos' : 'Ocultar saldos'}
              </button>
              <button
                type="button"
                onClick={handleExportCsv}
                className="btn btn-secondary"
                style={{
                  width: '100%',
                  justifyContent: 'flex-start',
                  padding: '9px 12px',
                  fontSize: 13,
                }}
              >
                Descargar movimientos
              </button>
              {data.mode === 'live' ? (
                <button
                  type="button"
                  onClick={() => void data.signOut()}
                  className="btn btn-ghost"
                  style={{
                    width: '100%',
                    justifyContent: 'flex-start',
                    padding: '9px 12px',
                    fontSize: 13,
                    color: 'var(--danger)',
                  }}
                >
                  Cerrar sesión
                </button>
              ) : null}
            </div>
          </aside>

          {/* Main Workspace */}
          <section style={{ display: 'grid', gap: 20 }}>
            {section === 'overview' ? (
              <>
                <div
                  className="card anim-fade-up"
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
                    <h1 className="font-display" style={{ margin: 0, fontSize: 28 }}>
                      Resumen y reportes
                    </h1>
                    <div style={{ fontSize: 13, color: 'var(--ink-muted)', marginTop: 2 }}>
                      {report.count} movimientos en el periodo seleccionado
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                    {(
                      [
                        ['expense', '+ Gasto'],
                        ['income', '+ Ingreso'],
                        ['transfer', '⇄ Transferir'],
                      ] as const
                    ).map(([kindKey, label]) => (
                      <button
                        key={kindKey}
                        type="button"
                        onClick={() => {
                          setEditingTx(null);
                          setNewKind(kindKey);
                          setSection('movements');
                        }}
                        className="btn btn-secondary"
                        style={{ padding: '8px 12px', fontSize: 12 }}
                      >
                        {label}
                      </button>
                    ))}
                    <span
                      className="panel-divider"
                      style={{ width: 1, height: 22, background: 'var(--border)', margin: '0 2px' }}
                    />
                    {(['day', 'week', 'month'] as const).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setPeriod(p)}
                        className={period === p ? 'btn btn-primary' : 'btn btn-secondary'}
                        style={{ padding: '8px 13px', fontSize: 13 }}
                      >
                        {p === 'day' ? 'Día' : p === 'week' ? 'Semana' : 'Mes'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* KPI strip */}
                <div className="stats-4">
                  <div className="card anim-fade-up" style={{ ['--delay' as string]: '130ms' }}>
                    <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--income)' }}>
                      Ingresos
                    </div>
                    <div
                      className="font-display tabular-nums kpi-value"
                      style={{ fontSize: 24, color: 'var(--income)', marginTop: 6 }}
                    >
                      {hidden ? '••••••' : formatCOP(report.income, 'plus')}
                    </div>
                  </div>

                  <div className="card anim-fade-up" style={{ ['--delay' as string]: '170ms' }}>
                    <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--ink-muted)' }}>
                      Gastos
                    </div>
                    <div
                      className="font-display tabular-nums kpi-value"
                      style={{ fontSize: 24, marginTop: 6 }}
                    >
                      {hidden ? '••••••' : formatCOP(report.expense, 'minus')}
                    </div>
                  </div>

                  <div className="card anim-fade-up" style={{ ['--delay' as string]: '210ms' }}>
                    <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--primary)' }}>
                      Balance del periodo
                    </div>
                    <div
                      className="font-display tabular-nums kpi-value"
                      style={{
                        fontSize: 24,
                        marginTop: 6,
                        color: report.income - report.expense >= 0 ? 'var(--income)' : 'var(--ink)',
                      }}
                    >
                      {hidden
                        ? '••••••'
                        : formatCOP(
                            Math.abs(report.income - report.expense),
                            report.income - report.expense >= 0 ? 'plus' : 'minus',
                          )}
                    </div>
                  </div>

                  <div className="card anim-fade-up" style={{ ['--delay' as string]: '250ms' }}>
                    <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--ink-muted)' }}>
                      Promedio diario
                    </div>
                    <div
                      className="font-display tabular-nums kpi-value"
                      style={{ fontSize: 24, marginTop: 6 }}
                    >
                      {mask(formatCOP(report.dailyAverage.expense))}
                    </div>
                  </div>
                </div>

                {/* Charts */}
                <div className="charts-2">
                  <div
                    className="card anim-fade-up"
                    style={{
                      ['--delay' as string]: '280ms',
                      display: 'grid',
                      gridTemplateRows: 'auto 1fr',
                      gap: 14,
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: 8,
                      }}
                    >
                      <span style={{ fontWeight: 600, fontSize: 15 }}>Ingresos vs Gastos</span>
                      <span className="chart-legend">
                        <span>
                          <i style={{ background: 'var(--income)' }} />
                          Ingresos
                        </span>
                        <span>
                          <i style={{ background: 'var(--primary)' }} />
                          Gastos
                        </span>
                      </span>
                    </div>

                    <div
                      role="img"
                      aria-label={`Ingresos ${formatCOP(report.income)} y gastos ${formatCOP(report.expense)} en el periodo`}
                      style={{
                        minHeight: 190,
                        height: '100%',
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
                        const tip = hidden
                          ? label
                          : `${label} · Ingresos ${formatCOP(bar.income)} · Gastos ${formatCOP(bar.expense)}`;
                        return (
                          <div
                            key={idx}
                            title={tip}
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
                    className="card anim-fade-up"
                    style={{ ['--delay' as string]: '320ms', display: 'grid', gap: 14 }}
                  >
                    <span style={{ fontWeight: 600, fontSize: 15 }}>Gastos por categoría</span>
                    {report.byCategory.length === 0 ? (
                      <div style={{ fontSize: 13, color: 'var(--ink-muted)' }}>
                        No hay gastos en este periodo.
                      </div>
                    ) : (
                      <div style={{ display: 'grid', gap: 16 }}>
                        <div style={{ display: 'flex', justifyContent: 'center' }}>
                          <svg
                            width="128"
                            height="128"
                            viewBox="0 0 42 42"
                            aria-label="Distribución de gastos"
                          >
                            <circle
                              cx="21"
                              cy="21"
                              r="15.9"
                              fill="transparent"
                              stroke="var(--surface-2)"
                              strokeWidth="5.2"
                            />
                            {donutSegments.map((seg) => (
                              <circle
                                key={seg.key}
                                cx="21"
                                cy="21"
                                r="15.9"
                                fill="transparent"
                                stroke={seg.color}
                                strokeWidth="5.2"
                                strokeDasharray={`${seg.percent} ${100 - seg.percent}`}
                                strokeDashoffset={seg.dashOffset}
                              />
                            ))}
                          </svg>
                        </div>

                        <div style={{ display: 'grid', gap: 10 }}>
                          {report.byCategory.map((slice, idx) => {
                            const cat = slice.categoryId
                              ? catById.get(slice.categoryId)
                              : undefined;
                            return (
                              <div
                                key={slice.categoryId ?? idx}
                                style={{ display: 'grid', gap: 5 }}
                              >
                                <div
                                  style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    fontSize: 13,
                                  }}
                                >
                                  <span
                                    style={{
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: 6,
                                      fontWeight: 500,
                                    }}
                                  >
                                    <span
                                      style={{
                                        width: 8,
                                        height: 8,
                                        borderRadius: 4,
                                        background: cat?.color ?? 'var(--primary)',
                                      }}
                                    />
                                    {cat?.name ?? 'Otros'}
                                  </span>
                                  <span
                                    className="tabular-nums"
                                    style={{ color: 'var(--ink-muted)' }}
                                  >
                                    {slice.percent}% · {mask(formatCOP(slice.amount))}
                                  </span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Pockets & Goals Snapshot */}
                <div className="charts-2">
                  <div className="card" style={{ display: 'grid', gap: 12 }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <span style={{ fontWeight: 600, fontSize: 15 }}>Tus bolsillos</span>
                      <button
                        type="button"
                        onClick={() => setSection('goals')}
                        className="btn btn-ghost"
                        style={{ padding: '4px 8px', fontSize: 12, color: 'var(--primary)' }}
                      >
                        Gestionar →
                      </button>
                    </div>
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                        gap: 10,
                      }}
                    >
                      {pockets
                        .filter((p) => !p.archived_at)
                        .slice(0, 4)
                        .map((p) => (
                          <div
                            key={p.id}
                            style={{
                              background: 'var(--surface-2)',
                              borderRadius: 14,
                              padding: 12,
                              display: 'grid',
                              gap: 4,
                            }}
                          >
                            <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                              {p.name}
                            </span>
                            <span className="tabular-nums font-display" style={{ fontSize: 18 }}>
                              {mask(formatCOP(balances.get(p.id) ?? 0))}
                            </span>
                          </div>
                        ))}
                    </div>
                  </div>

                  <div className="card" style={{ display: 'grid', gap: 12 }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <span style={{ fontWeight: 600, fontSize: 15 }}>Metas activas</span>
                      <button
                        type="button"
                        onClick={() => setSection('goals')}
                        className="btn btn-ghost"
                        style={{ padding: '4px 8px', fontSize: 12, color: 'var(--primary)' }}
                      >
                        Ver todas →
                      </button>
                    </div>
                    {goals.filter((g) => !g.archived_at).length === 0 ? (
                      <div style={{ fontSize: 13, color: 'var(--ink-muted)' }}>
                        Aún no tienes metas activas.
                      </div>
                    ) : (
                      <div style={{ display: 'grid', gap: 10 }}>
                        {goals
                          .filter((g) => !g.archived_at)
                          .slice(0, 3)
                          .map((g) => {
                            const saved = savedMap.get(g.id) ?? 0;
                            const pct = Math.min(100, Math.round((saved / g.target_amount) * 100));
                            return (
                              <div key={g.id} style={{ display: 'grid', gap: 6 }}>
                                <div
                                  style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    fontSize: 13,
                                  }}
                                >
                                  <span style={{ fontWeight: 500 }}>{g.name}</span>
                                  <span
                                    className="tabular-nums"
                                    style={{ color: 'var(--income)', fontWeight: 600 }}
                                  >
                                    {pct}%
                                  </span>
                                </div>
                                <div
                                  style={{
                                    height: 7,
                                    borderRadius: 999,
                                    background: 'var(--surface-2)',
                                    overflow: 'hidden',
                                  }}
                                >
                                  <div
                                    style={{
                                      width: `${pct}%`,
                                      height: '100%',
                                      borderRadius: 999,
                                      background: g.color,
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
                  onSubmit={handleSaveMovement}
                  className="card anim-fade-up"
                  style={{ display: 'grid', gap: 12 }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <div style={{ fontWeight: 600, fontSize: 16 }}>
                      {editingTx ? 'Editar movimiento' : 'Anotar movimiento'}
                    </div>
                    {editingTx ? (
                      <button
                        type="button"
                        className="btn btn-ghost"
                        style={{ padding: '4px 10px', fontSize: 12 }}
                        onClick={() => {
                          setEditingTx(null);
                          setNewAmount('');
                          setNewNote('');
                        }}
                      >
                        Cancelar edición
                      </button>
                    ) : null}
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
                      onChange={(e) =>
                        setNewKind(e.target.value as 'expense' | 'income' | 'transfer')
                      }
                    >
                      <option value="expense">Gasto</option>
                      <option value="income">Ingreso</option>
                      <option value="transfer">Transferencia</option>
                    </select>
                    <input
                      className="input"
                      placeholder="Monto en pesos (ej. 25000)"
                      value={newAmount}
                      onChange={(e) => setNewAmount(e.target.value)}
                    />
                    {newKind === 'transfer' ? (
                      <select
                        className="input"
                        value={formToPocketId}
                        onChange={(e) => setNewToPocketId(e.target.value)}
                      >
                        {pockets
                          .filter((p) => p.id !== formPocketId)
                          .map((p) => (
                            <option key={p.id} value={p.id}>
                              Hacia: {p.name}
                            </option>
                          ))}
                      </select>
                    ) : (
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
                    )}
                    <select
                      className="input"
                      value={formPocketId}
                      onChange={(e) => setNewPocketId(e.target.value)}
                    >
                      {pockets.map((p) => (
                        <option key={p.id} value={p.id}>
                          {newKind === 'transfer' ? `Desde: ${p.name}` : p.name}
                        </option>
                      ))}
                    </select>
                    <input
                      className="input"
                      placeholder="Nota opcional"
                      value={newNote}
                      onChange={(e) => setNewNote(e.target.value)}
                    />
                    <button type="submit" className="btn btn-primary">
                      {editingTx ? 'Guardar cambios' : 'Agregar'}
                    </button>
                  </div>
                </form>

                <div className="card anim-fade-up" style={{ display: 'grid', gap: 14 }}>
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
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      {(['all', 'expense', 'income', 'transfer'] as const).map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setTypeFilter(t)}
                          className={typeFilter === t ? 'btn btn-primary' : 'btn btn-secondary'}
                          style={{ padding: '8px 14px', fontSize: 13 }}
                        >
                          {t === 'all'
                            ? 'Todos'
                            : t === 'expense'
                              ? 'Gastos'
                              : t === 'income'
                                ? 'Ingresos'
                                : 'Transferencias'}
                        </button>
                      ))}
                    </div>
                  </div>

                  {groupedMovements.length === 0 ? (
                    <div style={{ fontSize: 14, color: 'var(--ink-muted)', padding: '12px 0' }}>
                      No hay movimientos que coincidan con tu búsqueda.
                    </div>
                  ) : (
                    <div style={{ display: 'grid', gap: 18 }}>
                      {groupedMovements.map(([day, group]) => (
                        <div key={day} style={{ display: 'grid', gap: 8 }}>
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              paddingBottom: 6,
                              borderBottom: '1px solid var(--border)',
                              fontSize: 12,
                              color: 'var(--ink-muted)',
                              fontWeight: 600,
                            }}
                          >
                            <span>{group.label}</span>
                            <span className="tabular-nums">
                              {hidden
                                ? '••••'
                                : formatCOP(
                                    Math.abs(group.net),
                                    group.net > 0 ? 'plus' : group.net < 0 ? 'minus' : 'none',
                                  )}
                            </span>
                          </div>

                          {group.items.map((tx) => {
                            const cat = tx.category_id
                              ? catById.get(tx.category_id)?.name
                              : undefined;
                            const pocket = pocketById.get(tx.pocket_id)?.name ?? 'Bolsillo';
                            const toPocket = tx.to_pocket_id
                              ? pocketById.get(tx.to_pocket_id)?.name
                              : undefined;
                            const sign =
                              tx.type === 'income'
                                ? 'plus'
                                : tx.type === 'expense'
                                  ? 'minus'
                                  : 'none';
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
                                  gap: 10,
                                  flexWrap: 'wrap',
                                }}
                              >
                                <div>
                                  <div style={{ fontWeight: 600, fontSize: 14 }}>
                                    {tx.note ||
                                      (tx.type === 'transfer'
                                        ? `Transferencia a ${toPocket ?? 'bolsillo'}`
                                        : cat || 'Movimiento')}
                                  </div>
                                  <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                                    {cat ? `${cat} · ` : ''}
                                    {pocket}
                                    {toPocket ? ` → ${toPocket}` : ''}
                                  </div>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                  <div
                                    className="tabular-nums"
                                    style={{
                                      fontWeight: 600,
                                      color: tx.type === 'income' ? 'var(--income)' : 'var(--ink)',
                                    }}
                                  >
                                    {hidden ? '••••••' : formatCOP(tx.amount, sign)}
                                  </div>
                                  {tx.type === 'expense' ||
                                  tx.type === 'income' ||
                                  tx.type === 'transfer' ? (
                                    <button
                                      type="button"
                                      className="btn btn-ghost"
                                      style={{ padding: '4px 8px', fontSize: 12 }}
                                      onClick={() => {
                                        setEditingTx(tx);
                                        setNewKind(
                                          tx.type === 'income'
                                            ? 'income'
                                            : tx.type === 'transfer'
                                              ? 'transfer'
                                              : 'expense',
                                        );
                                        setNewAmount(String(tx.amount));
                                        setNewPocketId(tx.pocket_id);
                                        setNewToPocketId(tx.to_pocket_id ?? '');
                                        setNewCategoryId(tx.category_id ?? '');
                                        setNewNote(tx.note ?? '');
                                      }}
                                    >
                                      Editar
                                    </button>
                                  ) : null}
                                  <button
                                    type="button"
                                    className="btn btn-ghost"
                                    style={{
                                      padding: '4px 8px',
                                      fontSize: 12,
                                      color: 'var(--danger)',
                                    }}
                                    onClick={() => void data.deleteMovement(tx.id)}
                                  >
                                    Borrar
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : null}

            {section === 'goals' ? (
              <WebGoalsPocketsSection
                data={data}
                goals={goals}
                pockets={pockets}
                savedMap={savedMap}
                balances={balances}
                pocketFilter={pocketFilter}
                setPocketFilter={setPocketFilter}
                hidden={hidden}
                refNow={REF_NOW}
              />
            ) : null}

            {section === 'reports' ? (
              <WebReportsSection
                transactions={transactions}
                categories={categories}
                pockets={pockets}
                now={REF_NOW}
                hidden={hidden}
                onExportCsv={handleExportCsv}
              />
            ) : null}

            {section === 'categories' ? (
              <WebCategoriesSection data={data} categories={categories} />
            ) : null}

            {section === 'assistant' ? (
              <WebAssistantSection
                transactions={transactions}
                categories={categories}
                pockets={pockets}
                goals={goals}
                prefs={data.profile?.prefs ?? null}
                now={REF_NOW}
                hidden={hidden}
              />
            ) : null}

            {section === 'account' ? (
              <div style={{ display: 'grid', gap: 18 }}>
                <div className="card anim-fade-up" style={{ display: 'grid', gap: 12 }}>
                  <h2 className="font-display" style={{ margin: 0, fontSize: 22 }}>
                    Tu cuenta
                  </h2>
                  <p style={{ fontSize: 14, color: 'var(--ink-muted)', margin: 0 }}>
                    {data.profile
                      ? `Sesión iniciada como ${data.profile.display_name} (@${data.profile.username}).`
                      : 'Sesión iniciada.'}
                  </p>
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                    <Link href="/privacidad" className="btn btn-secondary">
                      Leer política de privacidad
                    </Link>
                  </div>
                </div>

                {data.mode === 'live' ? (
                  <form
                    onSubmit={handleChangePassword}
                    className="card anim-fade-up"
                    style={{ display: 'grid', gap: 12, maxWidth: 460 }}
                  >
                    <h3 className="font-display" style={{ margin: 0, fontSize: 18 }}>
                      Cambiar contraseña
                    </h3>
                    <input
                      className="input"
                      type="password"
                      placeholder="Contraseña actual"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                    />
                    <input
                      className="input"
                      type="password"
                      placeholder="Nueva contraseña (mín. 8 caracteres, letra y número)"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                    />
                    {accountErr ? (
                      <div style={{ fontSize: 13, color: 'var(--danger)', fontWeight: 600 }}>
                        {accountErr}
                      </div>
                    ) : null}
                    {accountMsg ? (
                      <div style={{ fontSize: 13, color: 'var(--income)', fontWeight: 600 }}>
                        {accountMsg}
                      </div>
                    ) : null}
                    <button type="submit" className="btn btn-primary">
                      Actualizar contraseña
                    </button>
                  </form>
                ) : null}
              </div>
            ) : null}
          </section>
        </div>
      </main>
    </div>
  );
}
