'use client';

import {
  buildReport,
  formatCOP,
  type Category,
  type Period,
  type Pocket,
  type Transaction,
} from '@numis/shared';
import React, { useMemo, useState } from 'react';

interface WebReportsSectionProps {
  transactions: readonly Transaction[];
  categories: readonly Category[];
  pockets: readonly Pocket[];
  now: Date;
  hidden: boolean;
  onExportCsv: () => void;
}

const PERIOD_LABELS: Array<{ id: Period; label: string }> = [
  { id: 'day', label: 'Hoy' },
  { id: 'week', label: 'Semana' },
  { id: 'month', label: 'Mes' },
];

export function WebReportsSection({
  transactions,
  categories,
  pockets,
  now,
  hidden,
  onExportCsv,
}: WebReportsSectionProps) {
  const [period, setPeriod] = useState<Period>('month');
  const [pocketId, setPocketId] = useState<string>('');

  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const report = useMemo(
    () =>
      buildReport(transactions, {
        period,
        date: now,
        today: now,
        pocketId: pocketId || undefined,
      }),
    [transactions, period, pocketId, now],
  );

  const mask = (amount: number) => (hidden ? '••••••' : formatCOP(amount));
  const net = report.income - report.expense;
  const maxBar = Math.max(report.income, report.expense, 1);

  return (
    <section style={{ display: 'grid', gap: 18 }}>
      <div
        className="card"
        style={{
          padding: 20,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 14,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'grid', gap: 4 }}>
          <h2 className="font-display" style={{ fontSize: 22 }}>
            Reportes
          </h2>
          <p style={{ fontSize: 13, color: 'var(--ink-muted)' }}>
            Revisa cómo se mueven tus ingresos y gastos por período y categoría.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <div
            style={{
              display: 'inline-flex',
              background: 'var(--surface-2)',
              borderRadius: 12,
              padding: 4,
              gap: 4,
            }}
          >
            {PERIOD_LABELS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setPeriod(item.id)}
                className={period === item.id ? 'btn btn-primary' : 'btn btn-ghost'}
                style={{ padding: '6px 12px', fontSize: 13 }}
              >
                {item.label}
              </button>
            ))}
          </div>

          <select
            className="input"
            aria-label="Filtrar por bolsillo"
            value={pocketId}
            onChange={(e) => setPocketId(e.target.value)}
            style={{ width: 'auto', minWidth: 160, padding: '8px 12px', fontSize: 13 }}
          >
            <option value="">Todos los bolsillos</option>
            {pockets.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <button type="button" onClick={onExportCsv} className="btn btn-secondary" style={{ fontSize: 13 }}>
            Exportar CSV
          </button>
        </div>
      </div>

      {/* Summary KPIs */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: 14,
        }}
      >
        <div className="card" style={{ padding: 18, display: 'grid', gap: 6 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--income)' }}>INGRESOS</span>
          <span className="font-display tabular-nums" style={{ fontSize: 24, color: 'var(--income)' }}>
            {mask(report.income)}
          </span>
        </div>

        <div className="card" style={{ padding: 18, display: 'grid', gap: 6 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--primary)' }}>GASTOS</span>
          <span className="font-display tabular-nums" style={{ fontSize: 24 }}>
            {mask(report.expense)}
          </span>
        </div>

        <div className="card" style={{ padding: 18, display: 'grid', gap: 6 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--ink-muted)' }}>BALANCE DEL PERÍODO</span>
          <span
            className="font-display tabular-nums"
            style={{ fontSize: 24, color: net >= 0 ? 'var(--income)' : 'var(--danger)' }}
          >
            {net >= 0 ? `+${mask(net)}` : mask(net)}
          </span>
        </div>
      </div>

      {/* Comparison & Category breakdown */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
          gap: 16,
        }}
      >
        <div className="card" style={{ padding: 20, display: 'grid', gap: 14 }}>
          <h3 className="font-display" style={{ fontSize: 18 }}>
            Ingresos vs gastos
          </h3>
          <div style={{ display: 'grid', gap: 12 }}>
            <div style={{ display: 'grid', gap: 6 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                <span style={{ color: 'var(--ink-muted)' }}>Ingresos</span>
                <span className="tabular-nums" style={{ fontWeight: 600, color: 'var(--income)' }}>
                  {mask(report.income)}
                </span>
              </div>
              <div style={{ height: 10, borderRadius: 999, background: 'var(--surface-2)', overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${Math.round((report.income / maxBar) * 100)}%`,
                    height: '100%',
                    borderRadius: 999,
                    background: 'var(--income)',
                    transition: 'width 400ms ease',
                  }}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gap: 6 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                <span style={{ color: 'var(--ink-muted)' }}>Gastos</span>
                <span className="tabular-nums" style={{ fontWeight: 600 }}>
                  {mask(report.expense)}
                </span>
              </div>
              <div style={{ height: 10, borderRadius: 999, background: 'var(--surface-2)', overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${Math.round((report.expense / maxBar) * 100)}%`,
                    height: '100%',
                    borderRadius: 999,
                    background: 'var(--primary)',
                    transition: 'width 400ms ease',
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="card" style={{ padding: 20, display: 'grid', gap: 14 }}>
          <h3 className="font-display" style={{ fontSize: 18 }}>
            Gastos por categoría
          </h3>

          {report.byCategory.length === 0 ? (
            <p style={{ fontSize: 13, color: 'var(--ink-muted)' }}>
              Aún no hay gastos registrados en este período.
            </p>
          ) : (
            <div style={{ display: 'grid', gap: 10 }}>
              {report.byCategory.slice(0, 6).map((item) => {
                const cat = item.categoryId ? catMap.get(item.categoryId) : null;
                const pct = item.percent;
                return (
                  <div key={item.categoryId ?? 'sin-categoria'} style={{ display: 'grid', gap: 5 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                      <span style={{ fontWeight: 500 }}>{cat?.name ?? 'Sin categoría'}</span>
                      <span className="tabular-nums" style={{ color: 'var(--ink-muted)' }}>
                        <strong style={{ color: 'var(--ink)' }}>{mask(item.amount)}</strong> · {pct}%
                      </span>
                    </div>
                    <div style={{ height: 7, borderRadius: 999, background: 'var(--surface-2)', overflow: 'hidden' }}>
                      <div
                        style={{
                          width: `${pct}%`,
                          height: '100%',
                          borderRadius: 999,
                          background: 'var(--primary)',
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
    </section>
  );
}
