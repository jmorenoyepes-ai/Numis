'use client';

import { formatCOP } from '@numis/shared';
import Link from 'next/link';
import React, { useState } from 'react';

import {
  BorderBeamOverlay,
  NumberTicker,
  Reveal,
  SpotlightCard,
} from '@/components/web/MotionPrimitives';
import { NumisLogoMark, ThemeToggle } from '@/components/web/NumisBrand';

type ShowcaseTab = 'quick' | 'reports' | 'goals';

const QUICK_SAMPLES = [
  { label: 'Café', amount: 12500, roundup: 500 },
  { label: 'Bus', amount: 3200, roundup: 800 },
] as const;

const REPORT_BARS = [
  { day: 'Lun', inc: 0, exp: 38 },
  { day: 'Mar', inc: 45, exp: 52 },
  { day: 'Mié', inc: 92, exp: 34 },
  { day: 'Jue', inc: 0, exp: 61 },
  { day: 'Vie', inc: 30, exp: 74 },
  { day: 'Sáb', inc: 18, exp: 42 },
  { day: 'Dom', inc: 0, exp: 25 },
];

const DAILY_LIMIT = 80000;

export default function LandingPage() {
  const [hidden, setHidden] = useState(false);
  const [spentToday, setSpentToday] = useState(31500);
  const [goalSaved, setGoalSaved] = useState(780000);
  const [recentTitle, setRecentTitle] = useState('Café y pandebono');
  const [recentAmount, setRecentAmount] = useState(12500);
  const [activeShowcase, setActiveShowcase] = useState<ShowcaseTab>('quick');

  const availableToday = Math.max(0, DAILY_LIMIT - spentToday);
  const ratio = Math.max(0, Math.min(1, availableToday / DAILY_LIMIT));
  const ringR = 32;
  const ringCirc = 2 * Math.PI * ringR;
  const ringOffset = ringCirc * (1 - (hidden ? 0 : ratio));

  const triggerSample = (item: (typeof QUICK_SAMPLES)[number]) => {
    setSpentToday((prev) => prev + item.amount);
    setGoalSaved((prev) => prev + item.roundup);
    setRecentTitle(item.label);
    setRecentAmount(item.amount);
  };

  const resetPreview = () => {
    setSpentToday(31500);
    setGoalSaved(780000);
    setRecentTitle('Café y pandebono');
    setRecentAmount(12500);
  };

  return (
    <div className="terracota-backdrop dot-grid-bg" style={{ paddingBottom: 72 }}>
      {/* Clean Top Bar */}
      <div style={{ padding: '16px 24px 0', position: 'relative', zIndex: 20 }}>
        <header className="nav-sticky anim-fade-up" style={{ maxWidth: 1040 }}>
          <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <NumisLogoMark size={36} />
            <div>
              <div style={{ fontWeight: 700, fontSize: 16, letterSpacing: '-0.02em' }}>Numis</div>
              <div style={{ fontSize: 11, color: 'var(--ink-muted)' }}>Finanzas offline-first</div>
            </div>
          </Link>

          <nav style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <ThemeToggle />
            <Link href="/login" className="btn btn-ghost">
              Ya tengo cuenta
            </Link>
            <Link href="/registro" className="btn btn-primary btn-shimmer">
              Crear cuenta
            </Link>
          </nav>
        </header>
      </div>

      <main className="container" style={{ maxWidth: 1040, paddingTop: 44, position: 'relative', zIndex: 1 }}>
        {/* Hero: Balanced pitch + Live Interactive Product Preview */}
        <section className="hero-grid" style={{ gap: 44 }}>
          <div style={{ display: 'grid', gap: 20 }}>
            <span
              className="pill anim-fade-up"
              style={{
                ['--delay' as string]: '40ms',
                justifySelf: 'start',
                background: 'var(--primary-soft)',
                color: 'var(--primary)',
                border: '1px solid var(--border)',
              }}
            >
              ● Pagas, abres, anotas. Listo.
            </span>

            <h1
              className="font-display anim-fade-up"
              style={{
                ['--delay' as string]: '100ms',
                margin: 0,
                fontSize: 'clamp(2.5rem, 4.6vw, 3.9rem)',
                lineHeight: 1.05,
                letterSpacing: '-0.03em',
                fontWeight: 600,
              }}
            >
              Tu plata clara,{' '}
              <span style={{ color: 'var(--primary)' }}>sin enredos.</span>
            </h1>

            <p
              className="anim-fade-up"
              style={{
                ['--delay' as string]: '170ms',
                margin: 0,
                fontSize: 17,
                lineHeight: 1.6,
                color: 'var(--ink-muted)',
                maxWidth: 460,
              }}
            >
              Registra tus gastos en 3 segundos aunque no tengas internet, protege tus saldos en
              la calle y mira cómo crecen tus metas con cada redondeo.
            </p>

            <div
              className="anim-fade-up"
              style={{
                ['--delay' as string]: '240ms',
                display: 'flex',
                gap: 12,
                flexWrap: 'wrap',
                paddingTop: 4,
              }}
            >
              <Link
                href="/registro"
                className="btn btn-primary btn-shimmer"
                style={{ padding: '14px 24px', fontSize: 15 }}
              >
                Crear cuenta gratis →
              </Link>
              <Link
                href="/panel"
                className="btn btn-secondary"
                style={{ padding: '14px 22px', fontSize: 15 }}
              >
                Ver demo interactiva
              </Link>
            </div>
          </div>

          {/* Live App Preview Card (enough to feel the app without clutter) */}
          <div className="anim-scale-in" style={{ ['--delay' as string]: '150ms' }}>
            <div
              className="card"
              style={{
                position: 'relative',
                boxShadow: 'var(--shadow-hero)',
                padding: 24,
                display: 'grid',
                gap: 16,
              }}
            >
              <BorderBeamOverlay />

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <svg width={78} height={78} viewBox="0 0 78 78" aria-hidden="true">
                    <circle cx="39" cy="39" r={ringR} fill="none" stroke="var(--surface-2)" strokeWidth="7.5" />
                    <circle
                      cx="39"
                      cy="39"
                      r={ringR}
                      fill="none"
                      stroke={availableToday === 0 ? 'var(--danger)' : 'var(--primary)'}
                      strokeWidth="7.5"
                      strokeLinecap="round"
                      strokeDasharray={ringCirc}
                      strokeDashoffset={ringOffset}
                      transform="rotate(-90 39 39)"
                      style={{ transition: 'stroke-dashoffset 520ms cubic-bezier(0.22, 1, 0.36, 1)' }}
                    />
                    <text x="39" y="43" textAnchor="middle" fill="var(--ink)" fontSize="13" fontWeight="700">
                      {hidden ? '••%' : `${Math.round(ratio * 100)}%`}
                    </text>
                  </svg>

                  <div>
                    <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--ink-muted)' }}>
                      Disponible hoy
                    </div>
                    <div className="font-display tabular-nums" style={{ fontSize: 30, fontWeight: 600 }}>
                      {hidden ? '$ ••••••' : <NumberTicker value={availableToday} prefix="$ " formatCop durationMs={450} />}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setHidden((v) => !v)}
                  className="btn btn-secondary"
                  style={{ padding: '8px 12px', fontSize: 12 }}
                >
                  {hidden ? 'Mostrar' : 'Ojito'}
                </button>
              </div>

              {/* Clean 1-row quick test */}
              <div
                style={{
                  background: 'var(--surface-2)',
                  borderRadius: 14,
                  padding: '10px 12px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 8,
                }}
              >
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {QUICK_SAMPLES.map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => triggerSample(item)}
                      className="btn btn-secondary"
                      style={{ padding: '7px 12px', fontSize: 12, background: 'var(--surface)' }}
                    >
                      + {item.label} {formatCOP(item.amount)}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={resetPreview}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--primary)',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Reiniciar
                </button>
              </div>

              {/* 2 clean summary rows */}
              <div style={{ display: 'grid', gap: 10, borderTop: '1px solid var(--border)', paddingTop: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{recentTitle}</div>
                    <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>Último gasto anotado</div>
                  </div>
                  <div className="tabular-nums" style={{ fontWeight: 700 }}>
                    {hidden ? '••••' : formatCOP(recentAmount, 'minus')}
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>Meta · Viaje</div>
                    <div style={{ fontSize: 12, color: 'var(--income)' }}>Con redondeo automático</div>
                  </div>
                  <div className="tabular-nums" style={{ fontWeight: 700, color: 'var(--income)' }}>
                    {hidden ? '••••••' : formatCOP(goalSaved)}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Focused Tabbed Product Tour (one view at a time — zero visual clutter) */}
        <section style={{ marginTop: 64 }}>
          <Reveal>
            <SpotlightCard style={{ padding: 28, display: 'grid', gap: 20 }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 14,
                }}
              >
                <div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--primary)' }}>
                    ASÍ FUNCIONA POR DENTRO
                  </div>
                  <h2 className="font-display" style={{ margin: '4px 0 0', fontSize: 26 }}>
                    Explora lo esencial antes de entrar
                  </h2>
                </div>

                <div
                  style={{
                    display: 'flex',
                    gap: 6,
                    padding: 5,
                    borderRadius: 16,
                    background: 'var(--surface-2)',
                    border: '1px solid var(--border)',
                    flexWrap: 'wrap',
                  }}
                >
                  {(
                    [
                      ['quick', 'Registro rápido'],
                      ['reports', 'Reportes'],
                      ['goals', 'Metas y redondeo'],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setActiveShowcase(key)}
                      className="btn"
                      style={{
                        padding: '8px 14px',
                        borderRadius: 12,
                        fontSize: 13,
                        background: activeShowcase === key ? 'var(--primary)' : 'transparent',
                        color: activeShowcase === key ? 'var(--on-primary)' : 'var(--ink-muted)',
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {activeShowcase === 'quick' ? (
                <div className="charts-2 anim-fade-up" style={{ alignItems: 'center' }}>
                  <div style={{ display: 'grid', gap: 10 }}>
                    <h3 className="font-display" style={{ margin: 0, fontSize: 22 }}>
                      Teclado numérico propio y Modo bolsillo
                    </h3>
                    <p style={{ margin: 0, color: 'var(--ink-muted)', fontSize: 14, lineHeight: 1.6 }}>
                      Anotas en segundos sin depender del teclado del sistema ni mostrar tus saldos
                      cuando estás en la calle. Todo queda guardado localmente en SQLCipher y se
                      sincroniza cuando vuelve la señal.
                    </p>
                  </div>
                  <div
                    style={{
                      background: 'var(--surface-2)',
                      borderRadius: 18,
                      padding: 18,
                      display: 'grid',
                      gap: 10,
                    }}
                  >
                    <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--primary)' }}>
                      PRIVACIDAD INMEDIATA
                    </div>
                    <div style={{ fontWeight: 700, fontSize: 16 }}>
                      1 toque oculta todos tus montos en Inicio, Movimientos, Reportes y Metas.
                    </div>
                  </div>
                </div>
              ) : null}

              {activeShowcase === 'reports' ? (
                <div className="charts-2 anim-fade-up" style={{ alignItems: 'center' }}>
                  <div style={{ display: 'grid', gap: 10 }}>
                    <h3 className="font-display" style={{ margin: 0, fontSize: 22 }}>
                      Gráficas claras por día, semana o mes
                    </h3>
                    <p style={{ margin: 0, color: 'var(--ink-muted)', fontSize: 14, lineHeight: 1.6 }}>
                      Compara ingresos contra gastos y revisa en qué categorías se va tu dinero, con
                      exportación en CSV lista para Excel o Google Sheets.
                    </p>
                  </div>
                  <div
                    style={{
                      height: 130,
                      display: 'flex',
                      alignItems: 'flex-end',
                      gap: 10,
                      padding: '14px 14px 8px',
                      background: 'var(--surface-2)',
                      borderRadius: 18,
                    }}
                  >
                    {REPORT_BARS.map((bar, idx) => (
                      <div
                        key={bar.day}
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
                        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 3, height: '100%' }}>
                          {bar.inc > 0 ? (
                            <div
                              className="anim-bar"
                              style={{
                                ['--delay' as string]: `${idx * 45}ms`,
                                width: 9,
                                height: `${bar.inc}%`,
                                borderRadius: 5,
                                background: 'var(--income)',
                              }}
                            />
                          ) : null}
                          <div
                            className="anim-bar"
                            style={{
                              ['--delay' as string]: `${40 + idx * 45}ms`,
                              width: 9,
                              height: `${bar.exp}%`,
                              borderRadius: 5,
                              background: 'var(--primary)',
                            }}
                          />
                        </div>
                        <span style={{ fontSize: 11, color: 'var(--ink-muted)' }}>{bar.day}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              {activeShowcase === 'goals' ? (
                <div className="charts-2 anim-fade-up" style={{ alignItems: 'center' }}>
                  <div style={{ display: 'grid', gap: 10 }}>
                    <h3 className="font-display" style={{ margin: 0, fontSize: 22 }}>
                      Ahorro automático sin sentirlo
                    </h3>
                    <p style={{ margin: 0, color: 'var(--ink-muted)', fontSize: 14, lineHeight: 1.6 }}>
                      Cada gasto redondea al múltiplo que elijas y envía los pesos sobrantes a tu
                      meta activa, calculando cuánto ahorrar al día o a la semana.
                    </p>
                  </div>
                  <div
                    style={{
                      background: 'var(--surface-2)',
                      borderRadius: 18,
                      padding: 18,
                      display: 'grid',
                      gap: 10,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: 14 }}>
                      <span>Viaje a Santa Marta</span>
                      <span style={{ color: 'var(--income)' }}>65%</span>
                    </div>
                    <div style={{ height: 10, borderRadius: 999, background: 'var(--border)', overflow: 'hidden' }}>
                      <div
                        className="anim-progress"
                        style={{ width: '65%', height: '100%', borderRadius: 999, background: 'var(--income)' }}
                      />
                    </div>
                    <div className="tabular-nums" style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                      {hidden ? '•••••• de ••••••' : `${formatCOP(goalSaved)} de $ 1.200.000`}
                    </div>
                  </div>
                </div>
              ) : null}
            </SpotlightCard>
          </Reveal>
        </section>
      </main>
    </div>
  );
}
