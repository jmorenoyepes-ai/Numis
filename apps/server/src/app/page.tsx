'use client';

import Link from 'next/link';
import React, { useState } from 'react';

import {
  BorderBeamOverlay,
  NumberTicker,
  Reveal,
  SpotlightCard,
} from '@/components/web/MotionPrimitives';
import { NumisLogoMark, ThemeToggle } from '@/components/web/NumisBrand';

const MINI_BARS = [
  { label: 'Lun', inc: 28, exp: 42 },
  { label: 'Mar', inc: 0, exp: 65 },
  { label: 'Mié', inc: 90, exp: 38 },
  { label: 'Jue', inc: 18, exp: 54 },
  { label: 'Vie', inc: 40, exp: 78 },
  { label: 'Sáb', inc: 22, exp: 50 },
  { label: 'Dom', inc: 12, exp: 26 },
];

const QUICK_SIM_EXPENSES = [
  { label: 'Café', amount: 12500, roundup: 500, pocket: 'Efectivo' },
  { label: 'Bus', amount: 3200, roundup: 800, pocket: 'Nequi' },
  { label: 'Almuerzo', amount: 18400, roundup: 600, pocket: 'Nequi' },
] as const;

const MARQUEE_ITEMS = [
  'Cifrado SQLCipher 256-bit',
  'Modo bolsillo sin saldos',
  'Cálculos COP sin decimales',
  'Funciona 100% sin internet',
  'Redondeo automático a metas',
  'Exportación CSV para Excel',
  'Sincronización entre dispositivos',
  'Widget y accesos rápidos',
];

const INITIAL_DAILY_BUDGET = 80000;

export default function LandingPage() {
  const [hidden, setHidden] = useState(false);
  const [spentToday, setSpentToday] = useState(31500);
  const [goalBonus, setGoalBonus] = useState(2500);
  const [simFeed, setSimFeed] = useState<
    { id: number; title: string; pocket: string; amount: number; roundup: number }[]
  >([
    { id: 1, title: 'Café y pandebono', pocket: 'Efectivo', amount: 12500, roundup: 500 },
  ]);

  const availableToday = Math.max(0, INITIAL_DAILY_BUDGET - spentToday);
  const ratio = Math.max(0, Math.min(1, availableToday / INITIAL_DAILY_BUDGET));
  const ringR = 34;
  const ringCirc = 2 * Math.PI * ringR;
  const ringOffset = ringCirc * (1 - (hidden ? 0 : ratio));

  const simulateExpense = (item: (typeof QUICK_SIM_EXPENSES)[number]) => {
    setSpentToday((prev) => prev + item.amount);
    setGoalBonus((prev) => prev + item.roundup);
    setSimFeed((prev) => [
      {
        id: Date.now(),
        title: item.label,
        pocket: item.pocket,
        amount: item.amount,
        roundup: item.roundup,
      },
      ...prev.slice(0, 2),
    ]);
  };

  const resetSim = () => {
    setSpentToday(31500);
    setGoalBonus(2500);
    setSimFeed([
      { id: 1, title: 'Café y pandebono', pocket: 'Efectivo', amount: 12500, roundup: 500 },
    ]);
  };

  return (
    <div className="terracota-backdrop dot-grid-bg" style={{ paddingBottom: 88 }}>
      <div style={{ padding: '16px 24px 0', position: 'relative', zIndex: 20 }}>
        <header className="nav-sticky anim-fade-up" style={{ ['--delay' as string]: '0ms' }}>
          <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <NumisLogoMark size={38} />
            <div>
              <div style={{ fontWeight: 700, fontSize: 16, letterSpacing: '-0.02em' }}>Numis</div>
              <div style={{ fontSize: 11, color: 'var(--ink-muted)' }}>Finanzas offline-first</div>
            </div>
          </Link>

          <nav style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <a href="#como-funciona" className="btn btn-ghost">
              Cómo funciona
            </a>
            <Link href="/panel" className="btn btn-ghost">
              Panel demo
            </Link>
            <ThemeToggle />
            <Link href="/login" className="btn btn-primary">
              Entrar al panel →
            </Link>
          </nav>
        </header>
      </div>

      <main className="container" style={{ paddingTop: 48, position: 'relative', zIndex: 1 }}>
        {/* Hero */}
        <section className="hero-grid">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div
              className="pill anim-fade-up"
              style={{
                ['--delay' as string]: '60ms',
                alignSelf: 'flex-start',
                background: 'var(--primary-soft)',
                color: 'var(--primary)',
                border: '1px solid var(--border)',
              }}
            >
              ● Tu plata, sin enredos ni hojas de cálculo
            </div>

            <h1
              className="font-display anim-fade-up"
              style={{
                ['--delay' as string]: '130ms',
                margin: 0,
                fontSize: 'clamp(2.5rem, 4.7vw, 4rem)',
                lineHeight: 1.04,
                letterSpacing: '-0.03em',
                fontWeight: 600,
              }}
            >
              Pagas, abres, anotas.{' '}
              <span style={{ color: 'var(--primary)' }}>Listo.</span>
            </h1>

            <p
              className="anim-fade-up"
              style={{
                ['--delay' as string]: '200ms',
                margin: 0,
                fontSize: 17,
                lineHeight: 1.62,
                color: 'var(--ink-muted)',
                maxWidth: 520,
              }}
            >
              Anota ingresos y gastos en <strong>3 segundos</strong> desde tu iPhone o Android
              aunque no tengas internet. Tu disponible diario, tus metas con redondeo y tus reportes
              web usan exactamente los mismos cálculos.
            </p>

            <div
              className="anim-fade-up"
              style={{
                ['--delay' as string]: '270ms',
                display: 'flex',
                gap: 12,
                flexWrap: 'wrap',
                paddingTop: 4,
              }}
            >
              <Link
                href="/panel"
                className="btn btn-primary"
                style={{ padding: '14px 22px', fontSize: 15 }}
              >
                Explorar panel interactivo →
              </Link>
              <Link
                href="/login"
                className="btn btn-secondary"
                style={{ padding: '14px 22px', fontSize: 15 }}
              >
                Iniciar sesión
              </Link>
            </div>

            {/* Live animated KPI strip */}
            <div
              className="anim-fade-up"
              style={{
                ['--delay' as string]: '340ms',
                display: 'grid',
                gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                gap: 12,
                paddingTop: 10,
                maxWidth: 480,
              }}
            >
              <div
                style={{
                  background: 'var(--surface)',
                  border: '1px solid var(--border)',
                  borderRadius: 16,
                  padding: '12px 14px',
                }}
              >
                <div className="font-display" style={{ fontSize: 22, fontWeight: 600 }}>
                  <NumberTicker value={3} suffix=" seg" />
                </div>
                <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>Por registro</div>
              </div>
              <div
                style={{
                  background: 'var(--surface)',
                  border: '1px solid var(--border)',
                  borderRadius: 16,
                  padding: '12px 14px',
                }}
              >
                <div
                  className="font-display"
                  style={{ fontSize: 22, fontWeight: 600, color: 'var(--income)' }}
                >
                  <NumberTicker value={100} suffix="%" />
                </div>
                <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>Offline-first</div>
              </div>
              <div
                style={{
                  background: 'var(--surface)',
                  border: '1px solid var(--border)',
                  borderRadius: 16,
                  padding: '12px 14px',
                }}
              >
                <div
                  className="font-display"
                  style={{ fontSize: 22, fontWeight: 600, color: 'var(--primary)' }}
                >
                  <NumberTicker value={256} suffix="-bit" />
                </div>
                <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>SQLCipher</div>
              </div>
            </div>
          </div>

          {/* Interactive Hero Simulator with BorderBeam */}
          <div className="anim-scale-in" style={{ ['--delay' as string]: '180ms' }}>
            <div
              className="card"
              style={{
                position: 'relative',
                boxShadow: 'var(--shadow-hero)',
                padding: 26,
                display: 'flex',
                flexDirection: 'column',
                gap: 18,
              }}
            >
              <BorderBeamOverlay />

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <svg width={84} height={84} viewBox="0 0 84 84" aria-hidden="true">
                    <circle
                      cx="42"
                      cy="42"
                      r={ringR}
                      fill="none"
                      stroke="var(--surface-2)"
                      strokeWidth="8"
                    />
                    <circle
                      cx="42"
                      cy="42"
                      r={ringR}
                      fill="none"
                      stroke={availableToday === 0 ? 'var(--danger)' : 'var(--primary)'}
                      strokeWidth="8"
                      strokeLinecap="round"
                      strokeDasharray={ringCirc}
                      strokeDashoffset={ringOffset}
                      transform="rotate(-90 42 42)"
                      style={{ transition: 'stroke-dashoffset 520ms cubic-bezier(0.22, 1, 0.36, 1)' }}
                    />
                    <text
                      x="42"
                      y="46"
                      textAnchor="middle"
                      fill="var(--ink)"
                      fontSize="13"
                      fontWeight="700"
                    >
                      {hidden ? '••%' : `${Math.round(ratio * 100)}%`}
                    </text>
                  </svg>

                  <div>
                    <div style={{ fontSize: 12, color: 'var(--ink-muted)', fontWeight: 600 }}>
                      Disponible hoy (simulador en vivo)
                    </div>
                    <div
                      className="tabular-nums font-display"
                      style={{ fontSize: 32, fontWeight: 600, letterSpacing: '-0.03em' }}
                    >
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

              {/* Interactive quick expense simulator */}
              <div
                style={{
                  background: 'var(--surface-2)',
                  borderRadius: 16,
                  padding: 12,
                  display: 'grid',
                  gap: 8,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontSize: 12,
                    color: 'var(--ink-muted)',
                  }}
                >
                  <span>Prueba anotar un gasto rápido:</span>
                  <button
                    type="button"
                    onClick={resetSim}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--primary)',
                      fontWeight: 600,
                      cursor: 'pointer',
                      fontSize: 12,
                    }}
                  >
                    Reiniciar
                  </button>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {QUICK_SIM_EXPENSES.map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => simulateExpense(item)}
                      className="btn btn-secondary"
                      style={{
                        padding: '8px 12px',
                        fontSize: 12,
                        background: 'var(--surface)',
                      }}
                    >
                      + {item.label} ${new Intl.NumberFormat('es-CO').format(item.amount)}
                    </button>
                  ))}
                </div>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 12,
                }}
              >
                <div style={{ background: 'var(--income-soft)', borderRadius: 16, padding: 14 }}>
                  <div style={{ fontSize: 12, color: 'var(--income)', fontWeight: 600 }}>
                    Redondeo a meta
                  </div>
                  <div
                    className="tabular-nums"
                    style={{ fontSize: 18, fontWeight: 700, color: 'var(--income)', marginTop: 4 }}
                  >
                    {hidden ? '••••••' : <NumberTicker value={goalBonus} prefix="+$ " formatCop durationMs={450} />}
                  </div>
                </div>

                <div style={{ background: 'var(--surface-2)', borderRadius: 16, padding: 14 }}>
                  <div style={{ fontSize: 12, color: 'var(--ink-muted)', fontWeight: 600 }}>
                    Gastado hoy
                  </div>
                  <div className="tabular-nums" style={{ fontSize: 18, fontWeight: 700, marginTop: 4 }}>
                    {hidden ? '••••••' : <NumberTicker value={spentToday} prefix="−$ " formatCop durationMs={450} />}
                  </div>
                </div>
              </div>

              <div
                style={{
                  borderTop: '1px solid var(--border)',
                  paddingTop: 12,
                  display: 'grid',
                  gap: 8,
                }}
              >
                {simFeed.map((entry) => (
                  <div
                    key={entry.id}
                    style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{entry.title}</div>
                      <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                        {entry.pocket} · redondeo +$
                        {new Intl.NumberFormat('es-CO').format(entry.roundup)}
                      </div>
                    </div>
                    <div className="tabular-nums" style={{ fontWeight: 700 }}>
                      {hidden
                        ? '••••'
                        : `−$ ${new Intl.NumberFormat('es-CO').format(entry.amount)}`}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Infinite Marquee */}
        <section style={{ marginTop: 56 }}>
          <div className="marquee-mask">
            <div className="marquee-track">
              {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
                <span
                  key={idx}
                  className="pill"
                  style={{
                    background: 'var(--surface)',
                    border: '1px solid var(--border)',
                    color: 'var(--ink)',
                    padding: '9px 16px',
                    fontSize: 13,
                  }}
                >
                  <span style={{ color: 'var(--primary)' }}>◆</span>
                  {item}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* Spotlight Bento Showcase */}
        <section style={{ marginTop: 56 }}>
          <div className="bento-grid">
            <Reveal className="bento-span-7" delayMs={40}>
              <SpotlightCard style={{ height: '100%', display: 'grid', gap: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--primary)' }}>
                      REPORTES EN TIEMPO REAL
                    </div>
                    <h2 className="font-display" style={{ margin: '4px 0 0', fontSize: 26 }}>
                      Tus gráficas, sin configuraciones
                    </h2>
                  </div>
                  <span
                    className="pill"
                    style={{ background: 'var(--surface-2)', color: 'var(--ink-muted)' }}
                  >
                    Día · Semana · Mes
                  </span>
                </div>

                <div
                  style={{
                    height: 165,
                    display: 'flex',
                    alignItems: 'flex-end',
                    justifyContent: 'space-between',
                    gap: 12,
                    padding: '16px 12px 6px',
                    background: 'var(--surface-2)',
                    borderRadius: 16,
                  }}
                >
                  {MINI_BARS.map((bar, idx) => (
                    <div
                      key={bar.label}
                      style={{
                        flex: 1,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: 8,
                        height: '100%',
                        justifyContent: 'flex-end',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: '100%' }}>
                        {bar.inc > 0 ? (
                          <div
                            className="anim-bar"
                            style={{
                              ['--delay' as string]: `${160 + idx * 65}ms`,
                              width: 11,
                              height: `${bar.inc}%`,
                              borderRadius: 6,
                              background: 'var(--income)',
                            }}
                          />
                        ) : null}
                        <div
                          className="anim-bar"
                          style={{
                            ['--delay' as string]: `${200 + idx * 65}ms`,
                            width: 11,
                            height: `${bar.exp}%`,
                            borderRadius: 6,
                            background: 'var(--primary)',
                          }}
                        />
                      </div>
                      <span style={{ fontSize: 11, color: 'var(--ink-muted)', fontWeight: 600 }}>
                        {bar.label}
                      </span>
                    </div>
                  ))}
                </div>
              </SpotlightCard>
            </Reveal>

            <Reveal className="bento-span-5" delayMs={140}>
              <SpotlightCard
                glowColor="rgba(91, 107, 58, 0.22)"
                style={{
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 16,
                }}
              >
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--income)' }}>
                    METAS CON PLAN DE AHORRO
                  </div>
                  <h2 className="font-display" style={{ margin: '4px 0 0', fontSize: 26 }}>
                    Ahorra con cada vuelto
                  </h2>
                  <p
                    style={{
                      margin: '8px 0 0',
                      color: 'var(--ink-muted)',
                      fontSize: 14,
                      lineHeight: 1.55,
                    }}
                  >
                    Cada gasto sube al siguiente múltiplo y envía la diferencia directo a tu meta,
                    respetando el saldo real de tu bolsillo.
                  </p>
                </div>

                <div
                  style={{
                    background: 'var(--surface-2)',
                    borderRadius: 16,
                    padding: 16,
                    display: 'grid',
                    gap: 10,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontWeight: 600,
                      fontSize: 14,
                    }}
                  >
                    <span>Viaje a Santa Marta</span>
                    <span className="tabular-nums" style={{ color: 'var(--income)' }}>
                      65%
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
                        ['--delay' as string]: '320ms',
                        width: '65%',
                        height: '100%',
                        borderRadius: 999,
                        background: 'var(--income)',
                      }}
                    />
                  </div>
                  <div className="tabular-nums" style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                    {hidden ? '•••••• de ••••••' : '$ 780.000 de $ 1.200.000'}
                  </div>
                </div>
              </SpotlightCard>
            </Reveal>
          </div>
        </section>

        {/* 3-Step Workflow */}
        <section id="como-funciona" style={{ marginTop: 72 }}>
          <Reveal>
            <div style={{ textAlign: 'center', maxWidth: 620, margin: '0 auto 32px' }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--primary)' }}>
                DISEÑADO PARA EL DÍA A DÍA
              </div>
              <h2 className="font-display" style={{ margin: '6px 0 10px', fontSize: 34 }}>
                De la calle al reporte en tres pasos
              </h2>
              <p style={{ margin: 0, color: 'var(--ink-muted)', fontSize: 15, lineHeight: 1.6 }}>
                Sin formularios eternos ni depender de señal móvil.
              </p>
            </div>
          </Reveal>

          <div className="stats-3">
            {[
              {
                step: '01',
                title: 'Anota sin internet',
                desc: 'Teclado numérico propio, favoritos de un toque y modo bolsillo para cuidar tus saldos en público.',
              },
              {
                step: '02',
                title: 'Sincroniza en silencio',
                desc: 'Tu SQLite cifrado con SQLCipher guarda todo al instante y se sincroniza cuando vuelve la conexión.',
              },
              {
                step: '03',
                title: 'Analiza y exporta',
                desc: 'Revisa gráficas, metas y descarga tu historial en CSV compatible con Excel y Google Sheets.',
              },
            ].map((item, idx) => (
              <Reveal key={item.step} delayMs={idx * 90}>
                <SpotlightCard style={{ height: '100%', display: 'grid', gap: 10 }}>
                  <span
                    className="pill"
                    style={{
                      justifySelf: 'start',
                      background: 'var(--primary-soft)',
                      color: 'var(--primary)',
                    }}
                  >
                    Paso {item.step}
                  </span>
                  <h3 className="font-display" style={{ margin: 0, fontSize: 22 }}>
                    {item.title}
                  </h3>
                  <p style={{ margin: 0, fontSize: 14, color: 'var(--ink-muted)', lineHeight: 1.55 }}>
                    {item.desc}
                  </p>
                </SpotlightCard>
              </Reveal>
            ))}
          </div>
        </section>

        {/* Bottom CTA */}
        <Reveal delayMs={100} style={{ marginTop: 64 }}>
          <div
            className="card"
            style={{
              position: 'relative',
              padding: '36px 28px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 20,
            }}
          >
            <BorderBeamOverlay />
            <div>
              <h2 className="font-display" style={{ margin: 0, fontSize: 28 }}>
                ¿Listo para ver tus números claros?
              </h2>
              <p style={{ margin: '6px 0 0', color: 'var(--ink-muted)', fontSize: 15 }}>
                Explora el panel web interactivo o inicia sesión con tu cuenta de Numis.
              </p>
            </div>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <Link href="/panel" className="btn btn-primary" style={{ padding: '14px 22px' }}>
                Abrir panel demo →
              </Link>
              <Link href="/login" className="btn btn-secondary" style={{ padding: '14px 22px' }}>
                Iniciar sesión
              </Link>
            </div>
          </div>
        </Reveal>
      </main>
    </div>
  );
}
