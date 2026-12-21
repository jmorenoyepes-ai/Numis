'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import React, { useEffect, useState } from 'react';

import { NumisLogoMark, ThemeToggle } from '@/components/web/NumisBrand';
import { AppLinkQrCard, QrQuickLogin } from '@/components/web/QrQuickLogin';
import { useQrLogin } from '@/components/web/useQrLogin';
import { LandingBands } from '@/components/web/landing/LandingBands';
import { LandingFooter } from '@/components/web/landing/LandingFooter';
import { LandingShowcaseLeft } from '@/components/web/landing/LandingShowcaseLeft';
import { LandingShowcaseRight } from '@/components/web/landing/LandingShowcaseRight';

type EntryMode = 'qr' | 'code' | 'password';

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
  const [chartTick, setChartTick] = useState(0);

  useEffect(() => {
    // Las gráficas de muestra rotan solas, salvo con "reducir movimiento" activado.
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setInterval(() => {
      setChartTick((t) => t + 1);
    }, 3500);
    return () => window.clearInterval(id);
  }, []);

  // The download QR points to /app on this same site, which sends you to the current APK.
  // The modal only opens after a click, so `window` exists by then.
  const appDownloadUrl = downloadModalOpen ? `${window.location.origin}/app` : '';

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
            <Link href="/registro" className="btn btn-ghost hide-sm">
              Crear cuenta
            </Link>
            <Link href="/login" className="btn btn-primary">
              Entrar
            </Link>
            <ThemeToggle />
          </nav>
        </header>
      </div>

      <main className="container" style={{ paddingTop: 40, display: 'grid', gap: 56 }}>
        {/* Intro: qué es Numis, en una frase */}
        <section
          className="intro-stagger"
          style={{
            ['--delay' as string]: '60ms',
            display: 'grid',
            justifyItems: 'center',
            textAlign: 'center',
            gap: 14,
            marginBottom: -20,
          }}
        >
          <span
            className="pill"
            style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}
          >
            Finanzas personales · funciona sin internet
          </span>
          <h1
            className="font-display"
            style={{
              margin: 0,
              fontSize: 'clamp(2rem, 4.6vw, 3.25rem)',
              lineHeight: 1.08,
              letterSpacing: '-0.02em',
              maxWidth: 820,
            }}
          >
            Tu plata clara, en el celular{' '}
            <span style={{ color: 'var(--primary)', whiteSpace: 'nowrap' }}>y en la web</span>
          </h1>
          <p
            style={{
              margin: 0,
              fontSize: 16,
              lineHeight: 1.6,
              color: 'var(--ink-muted)',
              maxWidth: 560,
            }}
          >
            Anota un gasto en segundos, reparte tu plata en bolsillos y llega a tus metas. Todo
            queda en tu celular y se sincroniza cuando hay señal.
          </p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
            <Link href="/registro" className="btn btn-primary">
              Crear cuenta
            </Link>
            <button
              type="button"
              onClick={() => setDownloadModalOpen(true)}
              className="btn btn-secondary"
            >
              Descargar app
            </button>
          </div>
        </section>

        {/* Triptych: Side 3D Chart Cards + Centered Logo & Quick Login */}
        <section className="triptych-grid">
          {/* LEFT SIDE CARDS: Weekly Chart + Voice Dictation */}
          <LandingShowcaseLeft chartTick={chartTick} />

          {/* CENTER: Logo in the middle + Iniciar sesión rápido */}
          <div className="triptych-center intro-stagger" style={{ ['--delay' as string]: '140ms' }}>
            <div style={{ display: 'grid', justifyItems: 'center', textAlign: 'center', gap: 8 }}>
              <NumisLogoMark size={52} />
              <h2
                className="font-display"
                style={{ margin: 0, fontSize: 'clamp(1.4rem, 2.2vw, 1.75rem)', lineHeight: 1.15 }}
              >
                ¿Ya tienes cuenta? Entra rápido
              </h2>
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
                        <span
                          className="tabular-nums"
                          style={{ fontSize: 12, color: 'var(--ink-muted)' }}
                        >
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
                    style={{
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      color: 'var(--primary)',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Usar QR
                  </button>
                ) : null}
                {mode !== 'code' ? (
                  <button
                    type="button"
                    onClick={() => setMode('code')}
                    style={{
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      color: 'var(--primary)',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Código numérico
                  </button>
                ) : null}
                {mode !== 'password' ? (
                  <button
                    type="button"
                    onClick={() => setMode('password')}
                    style={{
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      color: 'var(--ink-muted)',
                      fontWeight: 500,
                      cursor: 'pointer',
                    }}
                  >
                    Usuario y clave
                  </button>
                ) : null}
              </div>
            </div>
          </div>

          {/* RIGHT SIDE CARDS: Category Donut Chart + Rounding Goal Progress */}
          <LandingShowcaseRight chartTick={chartTick} />
        </section>

        <LandingBands onDownload={() => setDownloadModalOpen(true)} />

        <LandingFooter onDownload={() => setDownloadModalOpen(true)} />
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
