'use client';

import {
  buildReport,
  csvFileName,
  formatCOP,
  movementsToCsv,
  pocketBalances,
  savedByGoal,
  totalBalance,
  type Period,
} from '@numis/shared';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import React, { useEffect, useMemo, useState } from 'react';

import { NumisLogoMark, ThemeToggle } from '@/components/web/NumisBrand';
import { FitAmount } from '@/components/web/panel/FitAmount';
import { PanelAccount } from '@/components/web/panel/PanelAccount';
import { PanelMovements } from '@/components/web/panel/PanelMovements';
import { PanelOverview, type QuickKind } from '@/components/web/panel/PanelOverview';
import { useNumisData } from '@/components/web/useNumisData';
import { WebAssistantSection } from '@/components/web/WebAssistantSection';
import { WebCategoriesSection } from '@/components/web/WebCategoriesSection';
import { WebGoalsPocketsSection } from '@/components/web/WebGoalsPocketsSection';
import { WebReportsSection } from '@/components/web/WebReportsSection';

type SectionTab =
  'overview' | 'movements' | 'reports' | 'goals' | 'categories' | 'assistant' | 'account';

const SECTIONS: readonly (readonly [SectionTab, string])[] = [
  ['overview', 'Resumen'],
  ['movements', 'Movimientos'],
  ['reports', 'Reportes'],
  ['goals', 'Metas y bolsillos'],
  ['categories', 'Categorías'],
  ['assistant', 'Pregúntale a Numis'],
  ['account', 'Cuenta'],
];

const railButton: React.CSSProperties = {
  width: '100%',
  justifyContent: 'flex-start',
  padding: '9px 12px',
  fontSize: 13,
};

/** Panel web (HU-71..HU-73). Cada pestaña vive en `components/web/panel` o `components/web/Web*Section`. */
export default function WebPanelPage() {
  const router = useRouter();
  const data = useNumisData();

  useEffect(() => {
    if (data.mode === 'demo') router.replace('/login');
  }, [data.mode, router]);

  const { pockets, categories, goals, transactions, now: REF_NOW } = data;
  const [section, setSection] = useState<SectionTab>('overview');
  const [period, setPeriod] = useState<Period>('week');
  const [pocketFilter, setPocketFilter] = useState<string | undefined>(undefined);
  const [hidden, setHidden] = useState(false);
  const [quickKind, setQuickKind] = useState<QuickKind>('expense');

  const catById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const pocketById = useMemo(() => new Map(pockets.map((p) => [p.id, p])), [pockets]);
  const goalById = useMemo(() => new Map(goals.map((g) => [g.id, g])), [goals]);
  const activePockets = useMemo(() => pockets.filter((p) => p.archived_at === null), [pockets]);
  const activeCategories = useMemo(
    () => categories.filter((c) => c.archived_at === null),
    [categories],
  );

  const balances = useMemo(() => pocketBalances(pockets, transactions), [pockets, transactions]);
  // Igual que el celular (docs/05): sin bolsillos archivados ni los que no cuentan en el total.
  const total = useMemo(() => totalBalance(pockets, balances), [pockets, balances]);

  const report = useMemo(
    () =>
      buildReport(transactions, { period, date: REF_NOW, today: REF_NOW, pocketId: pocketFilter }),
    [transactions, period, pocketFilter, REF_NOW],
  );
  const savedMap = useMemo(() => savedByGoal(transactions), [transactions]);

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
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = csvFileName(new Date());
    link.click();
    URL.revokeObjectURL(url);
  };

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
            style={{ padding: '12px 16px', fontSize: 13, color: 'var(--danger)', fontWeight: 500 }}
          >
            {data.error}
          </div>
        ) : null}

        <div className="workspace-shell">
          <aside
            className="card anim-fade-up workspace-rail"
            style={{
              ['--delay' as string]: '40ms',
              display: 'grid',
              gridTemplateColumns: 'minmax(0, 1fr)',
              gap: 14,
              padding: 18,
              minWidth: 0,
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
              }}
            >
              <Link
                href="/"
                style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}
              >
                <NumisLogoMark size={32} />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: 15 }}>Numis</div>
                  <div
                    title={data.profile ? `@${data.profile.username}` : undefined}
                    style={{
                      fontSize: 11,
                      color: 'var(--ink-muted)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {data.profile ? `@${data.profile.username}` : 'Tu cuenta'}
                  </div>
                </div>
              </Link>
              <ThemeToggle />
            </div>

            <div
              className="fit-host"
              style={{
                padding: '12px 10px',
                borderTop: '1px solid var(--border)',
                borderBottom: '1px solid var(--border)',
                minWidth: 0,
              }}
            >
              <div style={{ fontSize: 12, color: 'var(--ink-muted)', fontWeight: 500 }}>
                Saldo total
              </div>
              <FitAmount
                text={hidden ? '$ ••••••' : formatCOP(total)}
                size={24}
                className="font-display"
                style={{ marginTop: 2 }}
              />
            </div>

            <nav
              className="rail-nav"
              aria-label="Secciones del panel"
              style={{ display: 'grid', gap: 6 }}
            >
              {SECTIONS.map(([key, label]) => {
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
                aria-pressed={hidden}
                className="btn btn-secondary"
                style={railButton}
              >
                {hidden ? 'Mostrar saldos' : 'Ocultar saldos'}
              </button>
              <button
                type="button"
                onClick={handleExportCsv}
                disabled={transactions.length === 0}
                className="btn btn-secondary"
                style={railButton}
              >
                Descargar movimientos
              </button>
              <button
                type="button"
                onClick={() => void data.signOut()}
                className="btn btn-ghost"
                style={{ ...railButton, color: 'var(--danger)' }}
              >
                Cerrar sesión
              </button>
            </div>
          </aside>

          <section style={{ display: 'grid', gap: 20, minWidth: 0, alignContent: 'start' }}>
            {section === 'overview' ? (
              <PanelOverview
                report={report}
                period={period}
                onPeriod={setPeriod}
                hidden={hidden}
                catById={catById}
                pockets={activePockets}
                balances={balances}
                goals={goals}
                savedMap={savedMap}
                onQuickAdd={(kind) => {
                  setQuickKind(kind);
                  setSection('movements');
                }}
                onManage={() => setSection('goals')}
              />
            ) : null}

            {section === 'movements' ? (
              <PanelMovements
                key={quickKind}
                data={data}
                transactions={transactions}
                categories={activeCategories}
                pockets={activePockets}
                catById={catById}
                pocketById={pocketById}
                pocketFilter={pocketFilter}
                hidden={hidden}
                now={REF_NOW}
                initialKind={quickKind}
              />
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

            {section === 'account' ? <PanelAccount profile={data.profile} /> : null}
          </section>
        </div>
      </main>
    </div>
  );
}
