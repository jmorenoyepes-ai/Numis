'use client';

import {
  formatCOP,
  type Category,
  type Goal,
  type Period,
  type Pocket,
  type Report,
} from '@numis/shared';
import React, { useMemo } from 'react';

import { FitAmount } from './FitAmount';

export type QuickKind = 'expense' | 'income' | 'transfer';

interface PanelOverviewProps {
  report: Report;
  period: Period;
  onPeriod(period: Period): void;
  hidden: boolean;
  catById: ReadonlyMap<string, Category>;
  /** Bolsillos sin archivar. */
  pockets: readonly Pocket[];
  balances: ReadonlyMap<string, number>;
  goals: readonly Goal[];
  savedMap: ReadonlyMap<string, number>;
  onQuickAdd(kind: QuickKind): void;
  onManage(): void;
}

/** Texto largo en una línea: se corta con "…" y el nombre completo queda en el tooltip. */
const ellipsis: React.CSSProperties = {
  minWidth: 0,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
};

/** Pestaña "Resumen" del panel (HU-71): KPI, gráficas, bolsillos y metas. */
export function PanelOverview({
  report,
  period,
  onPeriod,
  hidden,
  catById,
  pockets,
  balances,
  goals,
  savedMap,
  onQuickAdd,
  onManage,
}: PanelOverviewProps) {
  const mask = (formatted: string) => (hidden ? '$ ••••••' : formatted);
  const maxBar = Math.max(1, ...report.bars.flatMap((b) => [b.income, b.expense]));
  const net = report.income - report.expense;
  const activeGoals = goals.filter((g) => !g.archived_at);

  const donutSegments = useMemo(() => {
    const top = report.byCategory.slice(0, 5);
    // Cada arco empieza donde terminó el anterior (25 = arriba, en las 12).
    return top.map((slice, idx) => {
      const cat = slice.categoryId ? catById.get(slice.categoryId) : undefined;
      const before = top.slice(0, idx).reduce((sum, s) => sum + s.percent, 0);
      return {
        key: slice.categoryId ?? 'otros',
        percent: slice.percent,
        color: cat?.color ?? 'var(--primary)',
        dashOffset: 25 - before,
      };
    });
  }, [report.byCategory, catById]);

  return (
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
            {report.count === 1
              ? '1 movimiento en el periodo seleccionado'
              : `${report.count.toLocaleString('es-CO')} movimientos en el periodo seleccionado`}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          {(
            [
              ['expense', '+ Gasto'],
              ['income', '+ Ingreso'],
              ['transfer', '⇄ Transferir'],
            ] as const
          ).map(([kind, label]) => (
            <button
              key={kind}
              type="button"
              onClick={() => onQuickAdd(kind)}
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
              onClick={() => onPeriod(p)}
              aria-pressed={period === p}
              className={period === p ? 'btn btn-primary' : 'btn btn-secondary'}
              style={{ padding: '8px 13px', fontSize: 13 }}
            >
              {p === 'day' ? 'Día' : p === 'week' ? 'Semana' : 'Mes'}
            </button>
          ))}
        </div>
      </div>

      {/* KPI */}
      <div className="stats-4">
        {(
          [
            ['Ingresos', 'var(--income)', 'var(--income)', formatCOP(report.income, 'plus')],
            ['Gastos', 'var(--ink-muted)', 'var(--ink)', formatCOP(report.expense, 'minus')],
            [
              'Balance del periodo',
              'var(--primary)',
              net >= 0 ? 'var(--income)' : 'var(--ink)',
              formatCOP(Math.abs(net), net >= 0 ? 'plus' : 'minus'),
            ],
            [
              'Promedio diario',
              'var(--ink-muted)',
              'var(--ink)',
              formatCOP(report.dailyAverage.expense),
            ],
          ] as const
        ).map(([label, labelColor, color, value], idx) => (
          <div
            key={label}
            className="card anim-fade-up fit-host"
            style={{ ['--delay' as string]: `${130 + idx * 40}ms` }}
          >
            <div style={{ fontSize: 12, fontWeight: 600, color: labelColor }}>{label}</div>
            <FitAmount
              text={hidden ? '$ ••••••' : value}
              size={24}
              className="font-display kpi-value"
              style={{ color, marginTop: 6 }}
            />
          </div>
        ))}
      </div>

      {/* Gráficas */}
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

          {report.count === 0 ? (
            <div
              style={{
                minHeight: 190,
                display: 'grid',
                gridTemplateColumns: 'minmax(0, 1fr)',
                placeItems: 'center',
                fontSize: 13,
                color: 'var(--ink-muted)',
                background: 'var(--surface-2)',
                borderRadius: 16,
                textAlign: 'center',
                padding: 16,
              }}
            >
              Sin movimientos en este periodo. Anota uno con &quot;+ Gasto&quot; o &quot;+
              Ingreso&quot;.
            </div>
          ) : (
            <div
              role="img"
              aria-label={
                hidden
                  ? 'Ingresos y gastos del periodo (montos ocultos)'
                  : `Ingresos ${formatCOP(report.income)} y gastos ${formatCOP(report.expense)} en el periodo`
              }
              style={{
                minHeight: 190,
                height: '100%',
                display: 'flex',
                alignItems: 'flex-end',
                gap: 10,
                padding: '16px 12px 8px',
                background: 'var(--surface-2)',
                borderRadius: 16,
                minWidth: 0,
              }}
            >
              {report.bars.slice(-10).map((bar, idx) => {
                const incH =
                  bar.income > 0 ? Math.max(8, Math.round((bar.income / maxBar) * 100)) : 0;
                const expH =
                  bar.expense > 0 ? Math.max(8, Math.round((bar.expense / maxBar) * 100)) : 0;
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
                      minWidth: 0,
                      height: '100%',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'flex-end',
                      gap: 6,
                    }}
                  >
                    <div
                      style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: '100%' }}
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
          )}
        </div>

        <div
          className="card anim-fade-up"
          style={{
            ['--delay' as string]: '320ms',
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1fr)',
            gap: 14,
            alignContent: 'start',
          }}
        >
          <span style={{ fontWeight: 600, fontSize: 15 }}>Gastos por categoría</span>
          {report.byCategory.length === 0 ? (
            <div style={{ fontSize: 13, color: 'var(--ink-muted)' }}>
              No hay gastos en este periodo.
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'center' }}>
                <svg
                  width="128"
                  height="128"
                  viewBox="0 0 42 42"
                  role="img"
                  aria-label="Distribución de gastos"
                  style={{ maxWidth: '100%', height: 'auto' }}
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

              <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 10 }}>
                {report.byCategory.slice(0, 8).map((slice, idx) => {
                  const cat = slice.categoryId ? catById.get(slice.categoryId) : undefined;
                  const name = cat?.name ?? 'Otros';
                  return (
                    <div
                      key={slice.categoryId ?? idx}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        gap: 10,
                        fontSize: 13,
                      }}
                    >
                      <span
                        title={name}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6,
                          fontWeight: 500,
                          minWidth: 0,
                        }}
                      >
                        <span
                          aria-hidden
                          style={{
                            width: 8,
                            height: 8,
                            flexShrink: 0,
                            borderRadius: 4,
                            background: cat?.color ?? 'var(--primary)',
                          }}
                        />
                        <span style={ellipsis}>{name}</span>
                      </span>
                      <span
                        className="tabular-nums"
                        style={{ color: 'var(--ink-muted)', flexShrink: 0, textAlign: 'right' }}
                      >
                        {slice.percent}% · {mask(formatCOP(slice.amount))}
                      </span>
                    </div>
                  );
                })}
                {report.byCategory.length > 8 ? (
                  <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                    Y {report.byCategory.length - 8} categorías más en Reportes.
                  </div>
                ) : null}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bolsillos y metas */}
      <div className="charts-2">
        <div
          className="card"
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1fr)',
            gap: 12,
            alignContent: 'start',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontWeight: 600, fontSize: 15 }}>Tus bolsillos</span>
            <button
              type="button"
              onClick={onManage}
              className="btn btn-ghost"
              style={{ padding: '4px 8px', fontSize: 12, color: 'var(--primary)' }}
            >
              Gestionar →
            </button>
          </div>
          {pockets.length === 0 ? (
            <div style={{ fontSize: 13, color: 'var(--ink-muted)' }}>
              Aún no tienes bolsillos. Crea el primero en &quot;Gestionar&quot;.
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(150px, 100%), 1fr))',
                gap: 10,
              }}
            >
              {pockets.slice(0, 4).map((p) => (
                <div
                  key={p.id}
                  title={p.name}
                  className="fit-host"
                  style={{
                    background: 'var(--surface-2)',
                    borderRadius: 14,
                    padding: 12,
                    display: 'grid',
                    gridTemplateColumns: 'minmax(0, 1fr)',
                    gap: 4,
                    minWidth: 0,
                  }}
                >
                  <span style={{ fontSize: 12, color: 'var(--ink-muted)', ...ellipsis }}>
                    {p.name}
                  </span>
                  <FitAmount
                    text={mask(formatCOP(balances.get(p.id) ?? 0))}
                    size={18}
                    className="font-display"
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        <div
          className="card"
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1fr)',
            gap: 12,
            alignContent: 'start',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontWeight: 600, fontSize: 15 }}>Metas activas</span>
            <button
              type="button"
              onClick={onManage}
              className="btn btn-ghost"
              style={{ padding: '4px 8px', fontSize: 12, color: 'var(--primary)' }}
            >
              Ver todas →
            </button>
          </div>
          {activeGoals.length === 0 ? (
            <div style={{ fontSize: 13, color: 'var(--ink-muted)' }}>
              Aún no tienes metas activas.
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 10 }}>
              {activeGoals.slice(0, 3).map((g) => {
                const saved = savedMap.get(g.id) ?? 0;
                // Con metas enormes un aporte real da 0 %: se muestra "< 1 %" para que no parezca vacía.
                const exact = g.target_amount > 0 ? (saved / g.target_amount) * 100 : 0;
                const pct = Math.min(100, Math.round(exact));
                const pctText = saved > 0 && pct === 0 ? '< 1%' : `${pct}%`;
                return (
                  <div
                    key={g.id}
                    style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 6 }}
                    title={g.name}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        gap: 10,
                        fontSize: 13,
                      }}
                    >
                      <span style={{ fontWeight: 500, ...ellipsis }}>{g.name}</span>
                      <span
                        className="tabular-nums"
                        style={{ color: 'var(--income)', fontWeight: 600, flexShrink: 0 }}
                      >
                        {pctText}
                      </span>
                    </div>
                    <div
                      role="progressbar"
                      aria-label={`Progreso de ${g.name}`}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={pct}
                      style={{
                        height: 7,
                        borderRadius: 999,
                        background: 'var(--surface-2)',
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          width: `${Math.max(pct, saved > 0 ? 1 : 0)}%`,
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
  );
}
