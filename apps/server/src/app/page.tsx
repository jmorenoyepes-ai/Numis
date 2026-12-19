'use client';

import { formatCOP } from '@numis/shared';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import React, { useEffect, useState } from 'react';

import { NumisLogoMark, ThemeToggle } from '@/components/web/NumisBrand';
import { AppLinkQrCard, QrQuickLogin } from '@/components/web/QrQuickLogin';
import { useQrLogin } from '@/components/web/useQrLogin';
import { ScrollReveal } from '@/components/web/ScrollReveal';
import { Tilt3DCard } from '@/components/web/Tilt3DCard';

type EntryMode = 'qr' | 'code' | 'password';

const WEEK_SNAPSHOTS = [
  {
    label: 'Esta semana',
    bars: [
      { day: 'L', inc: 22, exp: 48 },
      { day: 'M', inc: 0, exp: 64 },
      { day: 'M', inc: 88, exp: 36 },
      { day: 'J', inc: 16, exp: 52 },
      { day: 'V', inc: 38, exp: 76 },
      { day: 'S', inc: 24, exp: 44 },
      { day: 'D', inc: 10, exp: 28 },
    ],
  },
  {
    label: 'Semana pasada',
    bars: [
      { day: 'L', inc: 42, exp: 30 },
      { day: 'M', inc: 15, exp: 52 },
      { day: 'M', inc: 60, exp: 44 },
      { day: 'J', inc: 0, exp: 68 },
      { day: 'V', inc: 74, exp: 58 },
      { day: 'S', inc: 18, exp: 82 },
      { day: 'D', inc: 32, exp: 22 },
    ],
  },
  {
    label: 'Inicio de mes',
    bars: [
      { day: 'L', inc: 92, exp: 35 },
      { day: 'M', inc: 12, exp: 40 },
      { day: 'M', inc: 28, exp: 62 },
      { day: 'J', inc: 45, exp: 38 },
      { day: 'V', inc: 20, exp: 54 },
      { day: 'S', inc: 65, exp: 48 },
      { day: 'D', inc: 14, exp: 30 },
    ],
  },
];

const ROUNDUP_SAMPLES = [
  { label: 'Café', spent: 12_500, rounded: 15_000 },
  { label: 'Almuerzo', spent: 18_300, rounded: 20_000 },
  { label: 'Mercado', spent: 43_700, rounded: 45_000 },
];

const DONUT_SNAPSHOTS = [
  {
    label: 'Este mes',
    slices: [
      { label: 'Comida', pct: 38, color: 'var(--primary)' },
      { label: 'Transporte', pct: 24, color: 'var(--income)' },
      { label: 'Hogar', pct: 22, color: 'var(--warning)' },
      { label: 'Otros', pct: 16, color: 'var(--ink-muted)' },
    ],
  },
  {
    label: 'Mes pasado',
    slices: [
      { label: 'Comida', pct: 31, color: 'var(--primary)' },
      { label: 'Transporte', pct: 19, color: 'var(--income)' },
      { label: 'Hogar', pct: 34, color: 'var(--warning)' },
      { label: 'Otros', pct: 16, color: 'var(--ink-muted)' },
    ],
  },
  {
    label: 'Promedio',
    slices: [
      { label: 'Comida', pct: 44, color: 'var(--primary)' },
      { label: 'Transporte', pct: 28, color: 'var(--income)' },
      { label: 'Hogar', pct: 18, color: 'var(--warning)' },
      { label: 'Otros', pct: 10, color: 'var(--ink-muted)' },
    ],
  },
];

export default function HomePage() {
  const router = useRouter();
  const [mode, setMode] = useState<EntryMode>('qr');

  // Sign in with the phone, like WhatsApp Web (HU-93): the QR and the 6-digit code are the same request.
  const qr = useQrLogin(mode === 'qr' || mode === 'code', () => router.push('/panel'));

  // Download App QR modal (triggered ONLY from "Descargar app" button)
  const [downloadModalOpen, setDownloadModalOpen] = useState(false);

  // Standard password login mode
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  // Interactive side-card showcases
  const [sampleIdx, setSampleIdx] = useState(0);
  const [privacyBlur, setPrivacyBlur] = useState(false);
  const [chartTick, setChartTick] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setChartTick((t) => t + 1);
    }, 3500);
    return () => window.clearInterval(id);
  }, []);

  const weekSnapshot = WEEK_SNAPSHOTS[chartTick % WEEK_SNAPSHOTS.length] ?? WEEK_SNAPSHOTS[0];
  const donutSnapshot = DONUT_SNAPSHOTS[chartTick % DONUT_SNAPSHOTS.length] ?? DONUT_SNAPSHOTS[0];
  const donutArcs = donutSnapshot.slices.reduce<{
    items: Array<{ label: string; pct: number; color: string; offset: number }>;
    acc: number;
  }>(
    (state, slice) => {
      const offset = 25 - state.acc;
      state.items.push({ ...slice, offset });
      state.acc += slice.pct;
      return state;
    },
    { items: [], acc: 0 }
  ).items;

  // The download QR points to /app on this same site, which sends you to the current APK.
  // The modal only opens after a click, so `window` exists by then.
  const appDownloadUrl = downloadModalOpen ? `${window.location.origin}/app` : '';
  const activeSample = ROUNDUP_SAMPLES[sampleIdx] ?? ROUNDUP_SAMPLES[0];
  const roundupGain = activeSample.rounded - activeSample.spent;

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim() || !password.trim()) {
      setError('Ingresa tu usuario o correo y tu contraseña.');
      return;
    }
    setError(null);
    setSending(true);
    try {
      const response = await fetch('/api/v1/web/session', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ identifier: identifier.trim().replace(/^@/, ''), password }),
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        setError(body?.error?.message ?? 'No pudimos iniciar sesión. Intenta de nuevo.');
        return;
      }
      router.push('/panel');
    } catch {
      setError('Sin conexión. Revisa tu internet e intenta de nuevo.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="terracota-backdrop" style={{ minHeight: '100vh', paddingBottom: 56 }}>
      {/* Top Menu: Logo + Descargar app (button only) + Crear cuenta + Entrar + Icon ThemeToggle */}
      <div style={{ padding: '16px 24px 0' }}>
        <header className="nav-sticky intro-stagger" style={{ ['--delay' as string]: '0ms' }}>
          <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <NumisLogoMark size={34} />
            <span className="font-display" style={{ fontSize: 19 }}>
              Numis
            </span>
          </Link>

          <nav style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setDownloadModalOpen(true)}
              className="btn btn-secondary"
            >
              Descargar app
            </button>
            <Link href="/registro" className="btn btn-ghost">
              Crear cuenta
            </Link>
            <Link href="/login" className="btn btn-primary">
              Entrar
            </Link>
            <ThemeToggle />
          </nav>
        </header>
      </div>

      <main className="container" style={{ paddingTop: 34, display: 'grid', gap: 56 }}>
        {/* Triptych: Side 3D Chart Cards + Centered Logo & Quick Login */}
        <section className="triptych-grid">
          {/* LEFT SIDE CARDS: Weekly Chart + Voice Dictation */}
          <div className="triptych-side intro-stagger" style={{ ['--delay' as string]: '340ms' }}>
            <Tilt3DCard style={{ padding: 20, boxShadow: 'var(--shadow-card)' }}>
              <div style={{ display: 'grid', gap: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--primary)' }}>
                    GRÁFICA SEMANAL
                  </span>
                  <span style={{ fontSize: 11, color: 'var(--ink-muted)' }}>{weekSnapshot.label}</span>
                </div>
                <div
                  style={{
                    height: 110,
                    display: 'flex',
                    alignItems: 'flex-end',
                    justifyContent: 'space-between',
                    gap: 8,
                    padding: '10px 8px 4px',
                    background: 'var(--surface-2)',
                    borderRadius: 14,
                  }}
                >
                  {weekSnapshot.bars.map((b, idx) => (
                    <div
                      key={`${b.day}-${idx}`}
                      style={{
                        flex: 1,
                        height: '100%',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'flex-end',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 3, height: '100%' }}>
                        <div
                          className="anim-bar"
                          style={{
                            ['--delay' as string]: `${220 + idx * 60}ms`,
                            width: 7,
                            height: `${b.inc}%`,
                            opacity: b.inc > 0 ? 1 : 0,
                            borderRadius: 4,
                            background: 'var(--income)',
                            transition: 'height 500ms cubic-bezier(0.22, 1, 0.36, 1), opacity 300ms ease',
                          }}
                        />
                        <div
                          className="anim-bar"
                          style={{
                            ['--delay' as string]: `${260 + idx * 60}ms`,
                            width: 7,
                            height: `${b.exp}%`,
                            borderRadius: 4,
                            background: 'var(--primary)',
                            transition: 'height 500ms cubic-bezier(0.22, 1, 0.36, 1)',
                          }}
                        />
                      </div>
                      <span style={{ fontSize: 10, color: 'var(--ink-muted)', fontWeight: 600 }}>
                        {b.day}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </Tilt3DCard>

            <Tilt3DCard style={{ padding: 20, background: 'var(--surface-2)', boxShadow: 'var(--shadow-card)' }}>
              <div style={{ display: 'grid', gap: 10 }}>
                <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--ink-muted)' }}>
                  REGISTRO POR VOZ
                </span>
                <div
                  style={{
                    background: 'var(--surface)',
                    border: '1px solid var(--border)',
                    borderRadius: 12,
                    padding: '10px 12px',
                    fontSize: 14,
                    fontWeight: 500,
                  }}
                >
                  &ldquo;Gasté 12 mil en café&rdquo;
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                  <span style={{ color: 'var(--ink-muted)' }}>Comida</span>
                  <span className="tabular-nums" style={{ fontWeight: 600 }}>
                    −$ 12.000
                  </span>
                </div>
              </div>
            </Tilt3DCard>
          </div>

          {/* CENTER: Logo in the middle + Iniciar sesión rápido */}
          <div className="triptych-center intro-stagger" style={{ ['--delay' as string]: '140ms' }}>
            <div style={{ display: 'grid', justifyItems: 'center', textAlign: 'center', gap: 8 }}>
              <NumisLogoMark size={64} />
              <h1
                className="font-display"
                style={{ margin: 0, fontSize: 'clamp(1.65rem, 2.5vw, 2.1rem)', lineHeight: 1.15 }}
              >
                Iniciar sesión rápido
              </h1>
              <p style={{ margin: 0, fontSize: 13, color: 'var(--ink-muted)', maxWidth: 320 }}>
                Escanea con tu celular y confirma el acceso antes de entrar.
              </p>
            </div>

            <div
              className="card"
              style={{
                padding: 24,
                boxShadow: 'var(--shadow-hero)',
                display: 'grid',
                gap: 16,
              }}
            >
              {mode === 'qr' ? (
                <QrQuickLogin
                  compact
                  state={qr.state}
                  qrPayload={qr.payload}
                  expiresLabel={qr.expiresLabel}
                  manualCode={qr.code}
                  onCancel={qr.cancel}
                  onRefreshQr={qr.refresh}
                  onFallbackLogin={() => setMode('password')}
                />
              ) : null}

              {mode === 'code' ? (
                <div style={{ display: 'grid', gap: 12 }}>
                  <div className="font-display" style={{ fontSize: 18 }}>
                    Vincular con código
                  </div>
                  <div
                    role="status"
                    aria-live="polite"
                    style={{
                      background: 'var(--surface-2)',
                      borderRadius: 14,
                      padding: 16,
                      textAlign: 'center',
                      display: 'grid',
                      gap: 8,
                    }}
                  >
                    <span style={{ fontSize: 12, color: 'var(--ink-muted)', lineHeight: 1.45 }}>
                      {qr.state === 'awaiting_confirmation'
                        ? 'Tu celular recibió el código. Confirma allá para entrar.'
                        : qr.state === 'confirmed'
                          ? 'Acceso confirmado. Entrando…'
                          : 'En la app: Ajustes › Vincular dispositivo › Escribir el código'}
                    </span>
                    {qr.state === 'qr_ready' || qr.state === 'awaiting_confirmation' ? (
                      <>
                        <div
                          className="tabular-nums font-display"
                          style={{ fontSize: 28, letterSpacing: '0.14em', color: 'var(--primary)' }}
                        >
                          {qr.code || '··· ···'}
                        </div>
                        <span className="tabular-nums" style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                          {qr.expiresLabel}
                        </span>
                      </>
                    ) : null}
                    {qr.state === 'expired' || qr.state === 'cancelled' || qr.state === 'error' ? (
                      <>
                        <span style={{ fontSize: 13 }}>
                          {qr.state === 'error'
                            ? 'No pudimos crear el código. Revisa tu conexión.'
                            : qr.state === 'cancelled'
                              ? 'Se canceló el acceso.'
                              : 'El código venció.'}
                        </span>
                        <button type="button" className="btn btn-primary" onClick={qr.refresh}>
                          Generar otro código
                        </button>
                      </>
                    ) : null}
                  </div>
                </div>
              ) : null}

              {mode === 'password' ? (
                <form onSubmit={handlePasswordSubmit} style={{ display: 'grid', gap: 10 }}>
                  <div className="font-display" style={{ fontSize: 18 }}>
                    Usuario y contraseña
                  </div>
                  <input
                    className="input"
                    type="text"
                    placeholder="Usuario o correo"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    autoComplete="username"
                  />
                  <input
                    className="input"
                    type="password"
                    placeholder="Contraseña"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                  />
                  {error ? (
                    <div style={{ fontSize: 13, color: 'var(--danger)', fontWeight: 500 }}>
                      {error}
                    </div>
                  ) : null}
                  <button type="submit" className="btn btn-primary" disabled={sending}>
                    {sending ? 'Entrando…' : 'Entrar'}
                  </button>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                    <Link href="/recuperar" style={{ color: 'var(--ink-muted)' }}>
                      ¿Olvidaste tu clave?
                    </Link>
                    <Link href="/registro" style={{ color: 'var(--primary)', fontWeight: 600 }}>
                      Crear cuenta
                    </Link>
                  </div>
                </form>
              ) : null}

              {/* Mode switcher */}
              <div
                style={{
                  borderTop: '1px solid var(--border)',
                  paddingTop: 12,
                  display: 'flex',
                  justifyContent: 'center',
                  gap: 14,
                  flexWrap: 'wrap',
                  fontSize: 12,
                }}
              >
                {mode !== 'qr' ? (
                  <button
                    type="button"
                    onClick={() => setMode('qr')}
                    style={{ background: 'none', border: 'none', padding: 0, color: 'var(--primary)', fontWeight: 600, cursor: 'pointer' }}
                  >
                    Usar QR
                  </button>
                ) : null}
                {mode !== 'code' ? (
                  <button
                    type="button"
                    onClick={() => setMode('code')}
                    style={{ background: 'none', border: 'none', padding: 0, color: 'var(--primary)', fontWeight: 600, cursor: 'pointer' }}
                  >
                    Código numérico
                  </button>
                ) : null}
                {mode !== 'password' ? (
                  <button
                    type="button"
                    onClick={() => setMode('password')}
                    style={{ background: 'none', border: 'none', padding: 0, color: 'var(--ink-muted)', fontWeight: 500, cursor: 'pointer' }}
                  >
                    Usuario y clave
                  </button>
                ) : null}
              </div>
            </div>
          </div>

          {/* RIGHT SIDE CARDS: Category Donut Chart + Rounding Goal Progress */}
          <div className="triptych-side intro-stagger" style={{ ['--delay' as string]: '460ms' }}>
            <Tilt3DCard style={{ padding: 20, boxShadow: 'var(--shadow-card)' }}>
              <div style={{ display: 'grid', gap: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--income)' }}>
                    POR CATEGORÍA
                  </span>
                  <span style={{ fontSize: 11, color: 'var(--ink-muted)' }}>{donutSnapshot.label}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                  {/* Clean SVG Donut Ring */}
                  <svg width="78" height="78" viewBox="0 0 42 42" aria-label="Gráfica por categoría">
                    <circle cx="21" cy="21" r="15.9" fill="transparent" stroke="var(--surface-2)" strokeWidth="5.5" />
                    {donutArcs.map((arc) => (
                      <circle
                        key={arc.label}
                        cx="21"
                        cy="21"
                        r="15.9"
                        fill="transparent"
                        stroke={arc.color}
                        strokeWidth="5.5"
                        strokeDasharray={`${arc.pct} ${100 - arc.pct}`}
                        strokeDashoffset={arc.offset}
                        style={{
                          transition: 'stroke-dasharray 550ms cubic-bezier(0.22, 1, 0.36, 1), stroke-dashoffset 550ms cubic-bezier(0.22, 1, 0.36, 1)',
                        }}
                      />
                    ))}
                  </svg>

                  <div style={{ display: 'grid', gap: 5, flex: 1, fontSize: 12 }}>
                    {donutSnapshot.slices.map((s) => (
                      <div key={s.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--ink-muted)' }}>
                          <span style={{ width: 8, height: 8, borderRadius: 4, background: s.color }} />
                          {s.label}
                        </span>
                        <span className="tabular-nums" style={{ fontWeight: 600 }}>
                          {s.pct}%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </Tilt3DCard>

            <Tilt3DCard style={{ padding: 20, boxShadow: 'var(--shadow-card)' }}>
              <div style={{ display: 'grid', gap: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--income)' }}>
                    REDONDEO A METAS
                  </span>
                  <span className="tabular-nums" style={{ fontSize: 12, fontWeight: 600, color: 'var(--income)' }}>
                    +{formatCOP(roundupGain)}
                  </span>
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {ROUNDUP_SAMPLES.map((s, idx) => (
                    <button
                      key={s.label}
                      type="button"
                      onClick={() => setSampleIdx(idx)}
                      className={idx === sampleIdx ? 'btn btn-primary' : 'btn btn-secondary'}
                      style={{ padding: '4px 9px', fontSize: 11 }}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
                <div style={{ height: 8, borderRadius: 999, background: 'var(--surface-2)', overflow: 'hidden' }}>
                  <div
                    className="anim-progress"
                    style={{
                      width: `${Math.min(100, Math.round(((780_000 + roundupGain) / 1_200_000) * 100))}%`,
                      height: '100%',
                      borderRadius: 999,
                      background: 'var(--income)',
                    }}
                  />
                </div>
              </div>
            </Tilt3DCard>
          </div>
        </section>

        {/* Scroll Reveal Band 2: Bolsillos y Presupuestos */}
        <ScrollReveal>
          <section style={{ display: 'grid', gap: 20 }}>
            <div className="hero-grid" style={{ alignItems: 'center' }}>
              <Tilt3DCard style={{ padding: 22, boxShadow: 'var(--shadow-hero)' }}>
                <div style={{ display: 'grid', gap: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--primary)' }}>
                      BOLSILLOS Y PRESUPUESTOS
                    </span>
                    <span className="pill" style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}>
                      Sin regaños
                    </span>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                    {['Efectivo', 'Banco', 'Billetera'].map((name) => (
                      <div
                        key={name}
                        style={{
                          background: 'var(--surface-2)',
                          borderRadius: 12,
                          padding: '10px 8px',
                          textAlign: 'center',
                          fontSize: 12,
                          fontWeight: 600,
                        }}
                      >
                        {name}
                      </div>
                    ))}
                  </div>
                  <div style={{ background: 'var(--surface-2)', borderRadius: 14, padding: 14, display: 'grid', gap: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                      <span style={{ fontWeight: 500 }}>Comida este mes</span>
                      <span className="tabular-nums" style={{ color: 'var(--warning)', fontWeight: 600 }}>
                        80 %
                      </span>
                    </div>
                    <div style={{ height: 8, borderRadius: 999, background: 'var(--border)', overflow: 'hidden' }}>
                      <div style={{ width: '80%', height: '100%', borderRadius: 999, background: 'var(--warning)' }} />
                    </div>
                    <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                      &ldquo;Pilas: ya vas en el 80 % de lo de Comida este mes&rdquo;
                    </span>
                  </div>
                </div>
              </Tilt3DCard>

              <div style={{ display: 'grid', gap: 12 }}>
                <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--income)', letterSpacing: '0.05em' }}>
                  ORDEN SIN ESTRÉS
                </span>
                <h2 className="font-display" style={{ margin: 0, fontSize: 'clamp(1.5rem, 2.8vw, 2.1rem)' }}>
                  Tus bolsillos claros y avisos a tiempo
                </h2>
                <p style={{ margin: 0, fontSize: 15, color: 'var(--ink-muted)', lineHeight: 1.6 }}>
                  Separa efectivo, cuenta bancaria o billetera digital, define topes suaves por
                  categoría y recibe avisos amables antes de pasarte.
                </p>
              </div>
            </div>
          </section>
        </ScrollReveal>

        {/* Scroll Reveal Band: Privacy & Mobile Controls */}
        <ScrollReveal>
          <section className="ledger-band" style={{ padding: '42px 0' }}>
            <div className="hero-grid" style={{ alignItems: 'center' }}>
              <div style={{ display: 'grid', gap: 12 }}>
                <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--primary)', letterSpacing: '0.05em' }}>
                  PRIVACIDAD Y CONTROL
                </span>
                <h2 className="font-display" style={{ margin: 0, fontSize: 'clamp(1.5rem, 2.8vw, 2.1rem)' }}>
                  Oculta tus montos cuando estés acompañado
                </h2>
                <p style={{ margin: 0, fontSize: 15, color: 'var(--ink-muted)', lineHeight: 1.6 }}>
                  Activa el modo privado con un toque, protege la app con huella o rostro y lleva tu
                  libreta financiera sin publicidad.
                </p>
              </div>

              <Tilt3DCard style={{ padding: 22, boxShadow: 'var(--shadow-hero)' }}>
                <div style={{ display: 'grid', gap: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: 600, fontSize: 14 }}>Vista privada</span>
                    <button
                      type="button"
                      onClick={() => setPrivacyBlur((v) => !v)}
                      className="btn btn-secondary"
                      style={{ padding: '6px 12px', fontSize: 12 }}
                    >
                      {privacyBlur ? 'Mostrar' : 'Ocultar'}
                    </button>
                  </div>
                  <div style={{ background: 'var(--surface-2)', borderRadius: 14, padding: 14, display: 'grid', gap: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                      <span style={{ color: 'var(--ink-muted)' }}>Efectivo</span>
                      <span className="tabular-nums" style={{ fontWeight: 600 }}>
                        {privacyBlur ? '$ ••••••' : '$ 120.000'}
                      </span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                      <span style={{ color: 'var(--ink-muted)' }}>Meta de ahorro</span>
                      <span className="tabular-nums" style={{ fontWeight: 600, color: 'var(--income)' }}>
                        {privacyBlur ? '$ ••••••' : '$ 450.000'}
                      </span>
                    </div>
                  </div>
                </div>
              </Tilt3DCard>
            </div>
          </section>
        </ScrollReveal>

        {/* Clean Footer */}
        <footer
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
            fontSize: 13,
            color: 'var(--ink-muted)',
          }}
        >
          <span>Numis · Tus finanzas claras</span>
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setDownloadModalOpen(true)}
              style={{ background: 'none', border: 'none', padding: 0, color: 'var(--primary)', fontWeight: 600, cursor: 'pointer', fontSize: 13 }}
            >
              Descargar app
            </button>
            <Link href="/registro" style={{ color: 'var(--ink)' }}>
              Crear cuenta
            </Link>
            <Link href="/login" style={{ color: 'var(--ink)' }}>
              Entrar
            </Link>
            <Link href="/privacidad" style={{ color: 'var(--ink)' }}>
              Política de privacidad
            </Link>
          </div>
        </footer>
      </main>

      {/* Modal: "Descargar app" -> Muestra el QR solo al pulsar el botón */}
      {downloadModalOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Descargar la app de Numis"
          onClick={() => setDownloadModalOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(26, 20, 17, 0.56)',
            display: 'grid',
            placeItems: 'center',
            padding: 20,
            zIndex: 70,
          }}
        >
          <div
            className="card anim-scale-in"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 460,
              padding: 26,
              boxShadow: 'var(--shadow-hero)',
              display: 'grid',
              gap: 18,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 className="font-display" style={{ margin: 0, fontSize: 22 }}>
                Descargar app
              </h2>
              <button
                type="button"
                onClick={() => setDownloadModalOpen(false)}
                className="btn btn-ghost"
                style={{ padding: '6px 10px' }}
              >
                Cerrar
              </button>
            </div>
            <AppLinkQrCard appUrl={appDownloadUrl} />
          </div>
        </div>
      ) : null}
    </div>
  );
}
