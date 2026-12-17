'use client';

import { formatCOP } from '@numis/shared';
import Link from 'next/link';
import React, { useMemo, useState } from 'react';

import {
  BorderBeamOverlay,
  NumberTicker,
  Reveal,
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
  // Interactive iPhone Keypad Simulator state
  const [digits, setDigits] = useState('12500');
  const [selectedCat, setSelectedCat] = useState<string>('Café');
  const [pocketMode, setPocketMode] = useState(false);
  const [roundupStep, setRoundupStep] = useState<500 | 1000 | 2000>(1000);
  const [ledger, setLedger] = useState<LedgerItem[]>([
    { id: 1, category: 'Café', amount: 12500, roundup: 500, time: '08:15' },
    { id: 2, category: 'Transporte', amount: 3200, roundup: 800, time: '08:42' },
  ]);

  // Interactive Hormiga & Roundup Lab state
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
      ...prev.slice(0, 4),
    ]);
    setDigits('');
  };

  // Annual Hormiga vs Roundup calculation
  const yearlyHormiga = weeklySmallCount * avgSmallCost * 52;
  const perTxRoundup = useMemo(() => {
    const rem = avgSmallCost % roundupStep;
    return rem === 0 ? 0 : roundupStep - rem;
  }, [avgSmallCost, roundupStep]);
  const yearlyRoundupSaved = weeklySmallCount * perTxRoundup * 52;

  return (
    <div className="terracota-backdrop dot-grid-bg" style={{ paddingBottom: 88 }}>
      <div style={{ padding: '16px 24px 0', position: 'relative', zIndex: 20 }}>
        <header className="nav-sticky anim-fade-up">
          <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <NumisLogoMark size={38} />
            <div>
              <div style={{ fontWeight: 700, fontSize: 16, letterSpacing: '-0.02em' }}>Numis</div>
              <div style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
                Libreta offline-first · COP
              </div>
            </div>
          </Link>

          <nav style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <a href="#laboratorio" className="btn btn-ghost">
              Calculadora hormiga
            </a>
            <Link href="/panel" className="btn btn-ghost">
              Panel web
            </Link>
            <ThemeToggle />
            <Link href="/login" className="btn btn-primary">
              Entrar →
            </Link>
          </nav>
        </header>
      </div>

      <main className="container" style={{ paddingTop: 42, position: 'relative', zIndex: 1 }}>
        {/* Asymmetric Interactive Desk: Manifesto + Live Receipt Tape + Tactile iPhone */}
        <section className="hero-grid" style={{ alignItems: 'start' }}>
          <div style={{ display: 'grid', gap: 22, paddingTop: 10 }}>
            <div
              className="pill anim-fade-up"
              style={{
                ['--delay' as string]: '40ms',
                justifySelf: 'start',
                background: 'var(--primary-soft)',
                color: 'var(--primary)',
                border: '1px solid var(--border)',
              }}
            >
              ● Prueba el teclado real de Numis aquí mismo
            </div>

            <h1
              className="font-display anim-fade-up"
              style={{
                ['--delay' as string]: '100ms',
                margin: 0,
                fontSize: 'clamp(2.4rem, 4.5vw, 3.85rem)',
                lineHeight: 1.04,
                letterSpacing: '-0.03em',
                fontWeight: 600,
              }}
            >
              No es otro Excel bonito.{' '}
              <span style={{ color: 'var(--primary)' }}>Es tu libreta de bolsillo.</span>
            </h1>

            <p
              className="anim-fade-up"
              style={{
                ['--delay' as string]: '160ms',
                margin: 0,
                fontSize: 16,
                lineHeight: 1.65,
                color: 'var(--ink-muted)',
                maxWidth: 530,
              }}
            >
              En la calle anotas en <strong>3 segundos</strong> con tu propio teclado numérico y
              sin mostrar saldos. En casa revisas gráficas y exportas CSV. Marca un monto en el
              teléfono de la derecha y mira cómo se actualiza tu cinta del día:
            </p>

            {/* Live Perforated Ledger Tape */}
            <div
              className="ledger-tape anim-fade-up"
              style={{ ['--delay' as string]: '220ms', padding: '20px 22px 26px', display: 'grid', gap: 14 }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  borderBottom: '1px dashed var(--border)',
                  paddingBottom: 12,
                  flexWrap: 'wrap',
                  gap: 10,
                }}
              >
                <div>
                  <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--ink-muted)' }}>
                    CINTA DEL DÍA · EN VIVO
                  </div>
                  <div className="font-display tabular-nums" style={{ fontSize: 24, fontWeight: 600 }}>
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

              <div style={{ display: 'grid', gap: 10 }}>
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
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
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
                          +${new Intl.NumberFormat('es-CO').format(item.roundup)} a meta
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
              <Link href="/panel" className="btn btn-primary" style={{ padding: '14px 22px', fontSize: 15 }}>
                Abrir Panel Web completo →
              </Link>
              <Link href="/login" className="btn btn-secondary" style={{ padding: '14px 22px', fontSize: 15 }}>
                Iniciar sesión
              </Link>
            </div>
          </div>

          {/* Interactive Tactile iPhone Simulator */}
          <div className="anim-scale-in" style={{ ['--delay' as string]: '140ms', maxWidth: 380, width: '100%', justifySelf: 'center' }}>
            <div className="phone-bezel">
              <div className="phone-screen">
                <div className="phone-notch" />

                {/* Top bar inside phone */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 12,
                  }}
                >
                  <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--ink-muted)' }}>
                    {pocketMode ? 'MODO BOLSILLO ACTIVO' : 'REGISTRO RÁPIDO'}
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

                {/* Amount display */}
                <div
                  style={{
                    background: 'var(--surface)',
                    border: '1px solid var(--border)',
                    borderRadius: 18,
                    padding: '14px 16px',
                    textAlign: 'center',
                    marginBottom: 12,
                  }}
                >
                  <div
                    className="font-display tabular-nums"
                    style={{
                      fontSize: 34,
                      fontWeight: 600,
                      color: typedAmount > 0 ? 'var(--ink)' : 'var(--ink-muted)',
                    }}
                  >
                    {formatCOP(typedAmount)}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--income)', fontWeight: 600, marginTop: 2 }}>
                    {previewRoundup > 0
                      ? `Redondeo automático: +$${new Intl.NumberFormat('es-CO').format(previewRoundup)} a tu meta`
                      : 'Toca los números para probar'}
                  </div>
                </div>

                {/* Category chips */}
                <div
                  style={{
                    display: 'flex',
                    gap: 6,
                    flexWrap: 'wrap',
                    justifyContent: 'center',
                    marginBottom: 12,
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

                {/* Real Numis 4x3 keypad */}
                <div className="keypad-grid" style={{ marginBottom: 12 }}>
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
                  className="btn btn-primary"
                  style={{ width: '100%', padding: '13px 16px' }}
                >
                  Anotar en la cinta →
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Hormiga & Roundup Impact Lab */}
        <section id="laboratorio" style={{ marginTop: 76 }}>
          <Reveal>
            <SpotlightCard style={{ padding: 30, position: 'relative' }}>
              <BorderBeamOverlay />
              <div className="charts-2" style={{ alignItems: 'center' }}>
                <div style={{ display: 'grid', gap: 18 }}>
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--primary)' }}>
                      LABORATORIO DE IMPACTO ANUAL
                    </div>
                    <h2 className="font-display" style={{ margin: '4px 0 8px', fontSize: 30 }}>
                      ¿Cuánto se va en gastos hormiga sin darte cuenta?
                    </h2>
                    <p style={{ margin: 0, fontSize: 14, color: 'var(--ink-muted)', lineHeight: 1.55 }}>
                      Mueve los controles según tu semana real y mira cuánto puedes convertir en
                      ahorro automático con el redondeo de Numis.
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

                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink-muted)' }}>
                      Paso de redondeo:
                    </span>
                    {([500, 1000, 2000] as const).map((step) => (
                      <button
                        key={step}
                        type="button"
                        onClick={() => setRoundupStep(step)}
                        className={roundupStep === step ? 'btn btn-primary' : 'btn btn-secondary'}
                        style={{ padding: '7px 14px', fontSize: 13 }}
                      >
                        {formatCOP(step)}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Live Impact Results */}
                <div style={{ display: 'grid', gap: 14 }}>
                  <div
                    style={{
                      background: 'var(--surface-2)',
                      borderRadius: 18,
                      padding: 20,
                      border: '1px solid var(--border)',
                    }}
                  >
                    <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--ink-muted)' }}>
                      GASTO HORMIGA AL AÑO
                    </div>
                    <div className="font-display tabular-nums" style={{ fontSize: 34, fontWeight: 600, marginTop: 4 }}>
                      <NumberTicker value={yearlyHormiga} prefix="$ " formatCop durationMs={450} />
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 4 }}>
                      Son {weeklySmallCount * 52} compras pequeñas al año.
                    </div>
                  </div>

                  <div
                    style={{
                      background: 'var(--income-soft)',
                      borderRadius: 18,
                      padding: 20,
                      border: '1px solid var(--border)',
                    }}
                  >
                    <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--income)' }}>
                      AHORRO AUTOMÁTICO CON REDONDEO
                    </div>
                    <div
                      className="font-display tabular-nums"
                      style={{ fontSize: 34, fontWeight: 600, color: 'var(--income)', marginTop: 4 }}
                    >
                      <NumberTicker value={yearlyRoundupSaved} prefix="+$ " formatCop durationMs={450} />
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--income)', marginTop: 4 }}>
                      Directo a tu meta sin sentir el esfuerzo.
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
