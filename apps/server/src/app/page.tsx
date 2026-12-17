'use client';

import { formatCOP } from '@numis/shared';
import Link from 'next/link';
import React, { useMemo, useState } from 'react';

import {
  BorderBeamOverlay,
  Magnet,
  NumberTicker,
  Reveal,
  ScrollProgressBar,
  SpotlightCard,
} from '@/components/web/MotionPrimitives';
import { NumisLogoMark, ThemeToggle } from '@/components/web/NumisBrand';

const KEYPAD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0', '⌫'] as const;

const CATEGORIES = [
  { id: 'cafe', label: 'Café', defaultAmount: 8500 },
  { id: 'bus', label: 'Transporte', defaultAmount: 3200 },
  { id: 'comida', label: 'Comida', defaultAmount: 16400 },
  { id: 'antojo', label: 'Antojo', defaultAmount: 5500 },
] as const;

const DAILY_LIMIT = 90000;

interface LedgerItem {
  id: number;
  category: string;
  amount: number;
  roundup: number;
  time: string;
}

export default function LandingPage() {
  const [digits, setDigits] = useState('12500');
  const [selectedCat, setSelectedCat] = useState<string>('Café');
  const [pocketMode, setPocketMode] = useState(false);
  const [roundupStep, setRoundupStep] = useState<500 | 1000 | 2000>(1000);
  const [ledger, setLedger] = useState<LedgerItem[]>([
    { id: 1, category: 'Café', amount: 12500, roundup: 500, time: '08:15' },
    { id: 2, category: 'Transporte', amount: 3200, roundup: 800, time: '08:42' },
  ]);

  // Hormiga & Roundup Calculator state
  const [weeklySmallCount, setWeeklySmallCount] = useState(6);
  const [avgSmallCost, setAvgSmallCost] = useState(8500);

  const typedAmount = Number(digits) || 0;
  const previewRoundup = useMemo(() => {
    if (typedAmount <= 0) return 0;
    const rem = typedAmount % roundupStep;
    return rem === 0 ? 0 : roundupStep - rem;
  }, [typedAmount, roundupStep]);

  const totalSpentToday = useMemo(
    () => ledger.reduce((acc, item) => acc + item.amount, 0),
    [ledger],
  );
  const totalRoundupToday = useMemo(
    () => ledger.reduce((acc, item) => acc + item.roundup, 0),
    [ledger],
  );
  const availableToday = Math.max(0, DAILY_LIMIT - totalSpentToday);

  const handleKey = (key: string) => {
    if (key === '⌫') {
      setDigits((prev) => prev.slice(0, -1));
      return;
    }
    setDigits((prev) => {
      const next = (prev + key).replace(/^0+/, '');
      return next.length > 8 ? prev : next;
    });
  };

  const handleRecordOnPhone = () => {
    if (typedAmount <= 0) return;
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    setLedger((prev) => [
      {
        id: Date.now(),
        category: selectedCat,
        amount: typedAmount,
        roundup: previewRoundup,
        time: `${hh}:${mm}`,
      },
      ...prev.slice(0, 3),
    ]);
    setDigits('');
  };

  const yearlyHormiga = weeklySmallCount * avgSmallCost * 52;
  const perTxRoundup = useMemo(() => {
    const rem = avgSmallCost % roundupStep;
    return rem === 0 ? 0 : roundupStep - rem;
  }, [avgSmallCost, roundupStep]);
  const yearlyRoundupSaved = weeklySmallCount * perTxRoundup * 52;
  const savedRatioPct =
    yearlyHormiga > 0 ? Math.min(100, Math.round((yearlyRoundupSaved / yearlyHormiga) * 100)) : 0;

  return (
    <div className="terracota-backdrop dot-grid-bg" style={{ paddingBottom: 88 }}>
      <ScrollProgressBar />

      {/* Clean Top Bar */}
      <div style={{ padding: '16px 24px 0', position: 'relative', zIndex: 20 }}>
        <header className="nav-sticky anim-fade-up">
          <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <NumisLogoMark size={36} />
            <div>
              <div style={{ fontWeight: 700, fontSize: 16, letterSpacing: '-0.02em' }}>Numis</div>
              <div style={{ fontSize: 11, color: 'var(--ink-muted)' }}>Finanzas offline-first</div>
            </div>
          </Link>

          <nav style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <a href="#calculadora" className="btn btn-ghost">
              Calculadora
            </a>
            <ThemeToggle />
            <Link href="/login" className="btn btn-ghost">
              Entrar
            </Link>
            <Magnet strength={0.2}>
              <Link href="/registro" className="btn btn-primary btn-shimmer">
                Crear cuenta
              </Link>
            </Magnet>
          </nav>
        </header>
      </div>

      <main className="container" style={{ paddingTop: 38, position: 'relative', zIndex: 1 }}>
        {/* Hero: Live Ledger Tape + Interactive iPhone Keypad */}
        <section className="hero-grid" style={{ alignItems: 'start' }}>
          <div style={{ display: 'grid', gap: 20, paddingTop: 8 }}>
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
                fontSize: 'clamp(2.4rem, 4.4vw, 3.75rem)',
                lineHeight: 1.05,
                letterSpacing: '-0.03em',
                fontWeight: 600,
              }}
            >
              No es otro Excel bonito.{' '}
              <span className="text-gradient-shimmer">Es tu libreta de bolsillo.</span>
            </h1>

            <p
              className="anim-fade-up"
              style={{
                ['--delay' as string]: '160ms',
                margin: 0,
                fontSize: 16,
                lineHeight: 1.6,
                color: 'var(--ink-muted)',
                maxWidth: 500,
              }}
            >
              Prueba anotar un gasto en el teléfono de la derecha y mira cómo se actualiza tu cinta
              del día con redondeo automático y modo bolsillo:
            </p>

            {/* Live Perforated Ledger Tape */}
            <div
              className="ledger-tape anim-fade-up"
              style={{ ['--delay' as string]: '220ms', padding: '18px 20px 24px', display: 'grid', gap: 12 }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  borderBottom: '1px dashed var(--border)',
                  paddingBottom: 10,
                  flexWrap: 'wrap',
                  gap: 10,
                }}
              >
                <div>
                  <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--ink-muted)' }}>
                    CINTA DEL DÍA · EN VIVO
                  </div>
                  <div className="font-display tabular-nums" style={{ fontSize: 23, fontWeight: 600 }}>
                    {pocketMode ? (
                      'Saldos ocultos (Modo bolsillo)'
                    ) : (
                      <>
                        Disponible hoy:{' '}
                        <span style={{ color: availableToday === 0 ? 'var(--danger)' : 'var(--ink)' }}>
                          <NumberTicker value={availableToday} prefix="$ " formatCop durationMs={400} />
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <span
                  className="pill"
                  style={{ background: 'var(--income-soft)', color: 'var(--income)' }}
                >
                  Ahorrado hoy: +$
                  {new Intl.NumberFormat('es-CO').format(totalRoundupToday)}
                </span>
              </div>

              <div style={{ display: 'grid', gap: 8 }}>
                {ledger.map((item) => (
                  <div
                    key={item.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      fontSize: 14,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span
                        className="tabular-nums"
                        style={{ fontSize: 12, color: 'var(--ink-muted)', fontWeight: 600 }}
                      >
                        {item.time}
                      </span>
                      <span style={{ fontWeight: 600 }}>{item.category}</span>
                      {item.roundup > 0 ? (
                        <span
                          className="pill"
                          style={{
                            background: 'var(--income-soft)',
                            color: 'var(--income)',
                            padding: '2px 8px',
                            fontSize: 11,
                          }}
                        >
                          +${new Intl.NumberFormat('es-CO').format(item.roundup)}
                        </span>
                      ) : null}
                    </div>
                    <span className="tabular-nums" style={{ fontWeight: 700 }}>
                      {pocketMode ? '••••' : formatCOP(item.amount, 'minus')}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div
              className="anim-fade-up"
              style={{ ['--delay' as string]: '280ms', display: 'flex', gap: 12, flexWrap: 'wrap' }}
            >
              <Magnet>
                <Link
                  href="/registro"
                  className="btn btn-primary btn-shimmer"
                  style={{ padding: '14px 24px', fontSize: 15 }}
                >
                  Crear cuenta gratis →
                </Link>
              </Magnet>
              <Link
                href="/login"
                className="btn btn-secondary"
                style={{ padding: '14px 22px', fontSize: 15 }}
              >
                Ya tengo cuenta
              </Link>
            </div>
          </div>

          {/* Interactive Tactile iPhone Simulator */}
          <div
            className="anim-scale-in"
            style={{ ['--delay' as string]: '140ms', maxWidth: 365, width: '100%', justifySelf: 'center' }}
          >
            <div className="phone-bezel">
              <div className="phone-screen">
                <div className="phone-notch" />

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 10,
                  }}
                >
                  <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--ink-muted)' }}>
                    {pocketMode ? 'MODO BOLSILLO' : 'REGISTRO RÁPIDO'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPocketMode((v) => !v)}
                    className="pill"
                    style={{
                      border: '1px solid var(--border)',
                      background: pocketMode ? 'var(--primary)' : 'var(--surface-2)',
                      color: pocketMode ? 'var(--on-primary)' : 'var(--ink)',
                      cursor: 'pointer',
                      fontSize: 11,
                    }}
                  >
                    {pocketMode ? 'Salir bolsillo' : 'Modo bolsillo'}
                  </button>
                </div>

                <div
                  style={{
                    background: 'var(--surface)',
                    border: '1px solid var(--border)',
                    borderRadius: 18,
                    padding: '12px 14px',
                    textAlign: 'center',
                    marginBottom: 10,
                  }}
                >
                  <div
                    className="font-display tabular-nums"
                    style={{
                      fontSize: 32,
                      fontWeight: 600,
                      color: typedAmount > 0 ? 'var(--ink)' : 'var(--ink-muted)',
                    }}
                  >
                    {formatCOP(typedAmount)}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--income)', fontWeight: 600, marginTop: 2 }}>
                    {previewRoundup > 0
                      ? `Redondeo: +$${new Intl.NumberFormat('es-CO').format(previewRoundup)} a tu meta`
                      : 'Toca los números para probar'}
                  </div>
                </div>

                <div
                  style={{
                    display: 'flex',
                    gap: 6,
                    flexWrap: 'wrap',
                    justifyContent: 'center',
                    marginBottom: 10,
                  }}
                >
                  {CATEGORIES.map((cat) => {
                    const active = selectedCat === cat.label;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          setSelectedCat(cat.label);
                          setDigits(String(cat.defaultAmount));
                        }}
                        className="pill"
                        style={{
                          cursor: 'pointer',
                          border: '1px solid var(--border)',
                          background: active ? 'var(--primary-soft)' : 'var(--surface)',
                          color: active ? 'var(--primary)' : 'var(--ink-muted)',
                        }}
                      >
                        {cat.label}
                      </button>
                    );
                  })}
                </div>

                <div className="keypad-grid" style={{ marginBottom: 10 }}>
                  {KEYPAD_KEYS.map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => handleKey(k)}
                      className="keypad-btn tabular-nums"
                    >
                      {k}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleRecordOnPhone}
                  disabled={typedAmount <= 0}
                  className="btn btn-primary btn-shimmer"
                  style={{ width: '100%', padding: '12px 16px' }}
                >
                  Anotar en la cinta →
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Hormiga & Roundup Calculator */}
        <section id="calculadora" style={{ marginTop: 68 }}>
          <Reveal>
            <SpotlightCard style={{ padding: 28, position: 'relative' }}>
              <BorderBeamOverlay />
              <div className="charts-2" style={{ alignItems: 'center' }}>
                <div style={{ display: 'grid', gap: 16 }}>
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--primary)' }}>
                      CALCULADORA DE IMPACTO ANUAL
                    </div>
                    <h2 className="font-display" style={{ margin: '4px 0 6px', fontSize: 28 }}>
                      ¿Cuánto se va en gastos hormiga?
                    </h2>
                    <p style={{ margin: 0, fontSize: 14, color: 'var(--ink-muted)', lineHeight: 1.55 }}>
                      Ajusta tu semana y descubre cuánto convierte el redondeo automático en ahorro.
                    </p>
                  </div>

                  <label style={{ display: 'grid', gap: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 600 }}>
                      <span>Gastos pequeños por semana</span>
                      <span className="tabular-nums" style={{ color: 'var(--primary)' }}>
                        {weeklySmallCount} veces / semana
                      </span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={20}
                      value={weeklySmallCount}
                      onChange={(e) => setWeeklySmallCount(Number(e.target.value))}
                      className="numis-slider"
                    />
                  </label>

                  <label style={{ display: 'grid', gap: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 600 }}>
                      <span>Valor promedio de cada gasto</span>
                      <span className="tabular-nums" style={{ color: 'var(--primary)' }}>
                        {formatCOP(avgSmallCost)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={2500}
                      max={25000}
                      step={500}
                      value={avgSmallCost}
                      onChange={(e) => setAvgSmallCost(Number(e.target.value))}
                      className="numis-slider"
                    />
                  </label>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink-muted)' }}>
                      Redondeo:
                    </span>
                    {([500, 1000, 2000] as const).map((step) => (
                      <button
                        key={step}
                        type="button"
                        onClick={() => setRoundupStep(step)}
                        className={roundupStep === step ? 'btn btn-primary' : 'btn btn-secondary'}
                        style={{ padding: '7px 12px', fontSize: 13 }}
                      >
                        {formatCOP(step)}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Live Impact Results + Animated Comparison Bar */}
                <div style={{ display: 'grid', gap: 14 }}>
                  <div
                    style={{
                      background: 'var(--surface-2)',
                      borderRadius: 18,
                      padding: 18,
                      border: '1px solid var(--border)',
                    }}
                  >
                    <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--ink-muted)' }}>
                      GASTO HORMIGA AL AÑO
                    </div>
                    <div className="font-display tabular-nums" style={{ fontSize: 32, fontWeight: 600, marginTop: 4 }}>
                      <NumberTicker value={yearlyHormiga} prefix="$ " formatCop durationMs={450} />
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 2 }}>
                      {weeklySmallCount * 52} compras pequeñas al año
                    </div>
                  </div>

                  <div
                    style={{
                      background: 'var(--income-soft)',
                      borderRadius: 18,
                      padding: 18,
                      border: '1px solid var(--border)',
                      display: 'grid',
                      gap: 8,
                    }}
                  >
                    <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--income)' }}>
                      AHORRO AUTOMÁTICO CON REDONDEO
                    </div>
                    <div
                      className="font-display tabular-nums"
                      style={{ fontSize: 32, fontWeight: 600, color: 'var(--income)' }}
                    >
                      <NumberTicker value={yearlyRoundupSaved} prefix="+$ " formatCop durationMs={450} />
                    </div>
                    <div style={{ height: 8, borderRadius: 999, background: 'var(--surface)', overflow: 'hidden' }}>
                      <div
                        style={{
                          width: `${Math.max(6, savedRatioPct)}%`,
                          height: '100%',
                          borderRadius: 999,
                          background: 'var(--income)',
                          transition: 'width 320ms cubic-bezier(0.22, 1, 0.36, 1)',
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </SpotlightCard>
          </Reveal>
        </section>
      </main>
    </div>
  );
}
