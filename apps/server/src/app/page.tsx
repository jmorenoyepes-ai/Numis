'use client';

import { formatCOP } from '@numis/shared';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import React, { useState } from 'react';

import { NumisLogoMark, ThemeToggle } from '@/components/web/NumisBrand';
import { AppLinkQrCard, QrQuickLogin, type QrAuthState } from '@/components/web/QrQuickLogin';
import { ScrollReveal } from '@/components/web/ScrollReveal';
import { Tilt3DCard } from '@/components/web/Tilt3DCard';

type EntryMode = 'qr' | 'code' | 'password';

const WEEK_BARS = [
  { day: 'L', inc: 22, exp: 48 },
  { day: 'M', inc: 0, exp: 64 },
  { day: 'M', inc: 88, exp: 36 },
  { day: 'J', inc: 16, exp: 52 },
  { day: 'V', inc: 38, exp: 76 },
  { day: 'S', inc: 24, exp: 44 },
  { day: 'D', inc: 10, exp: 28 },
];

const ROUNDUP_SAMPLES = [
  { label: 'Café', spent: 12_500, rounded: 15_000 },
  { label: 'Almuerzo', spent: 18_300, rounded: 20_000 },
  { label: 'Mercado', spent: 43_700, rounded: 45_000 },
];

const DONUT_SLICES = [
  { label: 'Comida', pct: 38, color: 'var(--primary)' },
  { label: 'Transporte', pct: 24, color: 'var(--income)' },
  { label: 'Hogar', pct: 22, color: 'var(--warning)' },
  { label: 'Otros', pct: 16, color: 'var(--ink-muted)' },
];

export default function HomePage() {
  const router = useRouter();
  const [mode, setMode] = useState<EntryMode>('qr');

  // QR flow state (8 states, mandatory confirmation before entering)
  const [qrState, setQrState] = useState<QrAuthState>('qr_ready');
  const [qrSeed, setQrSeed] = useState(1);
  const [confirmLoading, setConfirmLoading] = useState(false);

  // Download App QR modal (triggered ONLY from "Descargar app" button)
  const [downloadModalOpen, setDownloadModalOpen] = useState(false);

  // Pairing code mode
  const [pairingCode] = useState('482-917');
  const [codeUsername, setCodeUsername] = useState('');
  const [codeSent, setCodeSent] = useState(false);

  // Standard password login mode
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  // Interactive side-card showcases
  const [sampleIdx, setSampleIdx] = useState(0);
  const [privacyBlur, setPrivacyBlur] = useState(false);

  const qrPayload = `numis://qr?c=A74${qrSeed}`;
  const appDownloadUrl = 'https://numis-drab.vercel.app/app';
  const activeSample = ROUNDUP_SAMPLES[sampleIdx] ?? ROUNDUP_SAMPLES[0];
  const roundupGain = activeSample.rounded - activeSample.spent;

  const handleConfirmQr = () => {
    setConfirmLoading(true);
    setTimeout(() => {
      setConfirmLoading(false);
      setQrState('confirmed');
    }, 500);
  };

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
                  <span style={{ fontSize: 11, color: 'var(--ink-muted)' }}>Ingresos vs gastos</span>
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
                  {WEEK_BARS.map((b, idx) => (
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
                        {b.inc > 0 ? (
                          <div
                            className="anim-bar"
                            style={{
                              ['--delay' as string]: `${220 + idx * 60}ms`,
                              width: 7,
                              height: `${b.inc}%`,
                              borderRadius: 4,
                              background: 'var(--income)',
                            }}
                          />
                        ) : null}
                        <div
                          className="anim-bar"
                          style={{
                            ['--delay' as string]: `${260 + idx * 60}ms`,
                            width: 7,
                            height: `${b.exp}%`,
                            borderRadius: 4,
                            background: 'var(--primary)',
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
                <div style={{ display: 'grid', gap: 10 }}>
                  <QrQuickLogin
                    compact
                    state={qrState}
                    qrPayload={qrPayload}
                    confirmLoading={confirmLoading}
                    onConfirm={handleConfirmQr}
                    onCancel={() => setQrState('cancelled')}
                    onRefreshQr={() => {
                      setQrSeed((s) => s + 1);
                      setQrState('qr_ready');
                    }}
                    onFallbackLogin={() => setMode('password')}
                  />
                  {qrState === 'qr_ready' ? (
                    <button
                      type="button"
                      onClick={() => setQrState('awaiting_confirmation')}
                      className="btn btn-ghost"
                      style={{ justifySelf: 'center', padding: '4px 8px', fontSize: 12, color: 'var(--primary)' }}
                    >
                      Probar confirmación →
                    </button>
                  ) : null}
                </div>
              ) : null}

              {mode === 'code' ? (
                <div style={{ display: 'grid', gap: 12 }}>
                  <div className="font-display" style={{ fontSize: 18 }}>
                    Vincular con código
                  </div>
                  {!codeSent ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!codeUsername.trim()) return;
                        setCodeSent(true);
                      }}
                      style={{ display: 'grid', gap: 10 }}
                    >
                      <input
                        className="input"
                        type="text"
                        placeholder="Tu @usuario"
                        value={codeUsername}
                        onChange={(e) => setCodeUsername(e.target.value)}
                      />
                      <button type="submit" className="btn btn-primary">
                        Generar código
                      </button>
                    </form>
                  ) : (
                    <div
                      style={{
                        background: 'var(--surface-2)',
                        borderRadius: 14,
                        padding: 16,
                        textAlign: 'center',
                        display: 'grid',
                        gap: 8,
                      }}
                    >
                      <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                        Confirma en tu celular (@{codeUsername.replace(/^@/, '')}):
                      </span>
                      <div
                        className="tabular-nums font-display"
                        style={{ fontSize: 28, letterSpacing: '0.14em', color: 'var(--primary)' }}
                      >
                        {pairingCode}
                      </div>
                      <button
                        type="button"
                        className="btn btn-ghost"
                        style={{ justifySelf: 'center', fontSize: 12 }}
                        onClick={() => setCodeSent(false)}
                      >
                        Cambiar usuario
                      </button>
                    </div>
                  )}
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
                <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--income)' }}>
                  POR CATEGORÍA
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                  {/* Clean SVG Donut Ring */}
                  <svg width="78" height="78" viewBox="0 0 42 42" aria-label="Gráfica por categoría">
                    <circle cx="21" cy="21" r="15.9" fill="transparent" stroke="var(--surface-2)" strokeWidth="5.5" />
                    <circle
                      cx="21"
                      cy="21"
                      r="15.9"
                      fill="transparent"
                      stroke="var(--primary)"
                      strokeWidth="5.5"
                      strokeDasharray="38 62"
                      strokeDashoffset="25"
                    />
                    <circle
                      cx="21"
                      cy="21"
                      r="15.9"
                      fill="transparent"
                      stroke="var(--income)"
                      strokeWidth="5.5"
                      strokeDasharray="24 76"
                      strokeDashoffset="-13"
                    />
                    <circle
                      cx="21"
                      cy="21"
                      r="15.9"
                      fill="transparent"
                      stroke="var(--warning)"
                      strokeWidth="5.5"
                      strokeDasharray="22 78"
                      strokeDashoffset="-37"
                    />
                  </svg>

                  <div style={{ display: 'grid', gap: 5, flex: 1, fontSize: 12 }}>
                    {DONUT_SLICES.map((s) => (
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
