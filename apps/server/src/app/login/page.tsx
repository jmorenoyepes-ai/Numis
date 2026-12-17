'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import React, { useState } from 'react';

import { SpotlightCard } from '@/components/web/MotionPrimitives';
import { NumisLogoMark, ThemeToggle } from '@/components/web/NumisBrand';
import { saveWebSession, sessionFromLoginIdentifier } from '@/components/web/webSession';

export default function WebLoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim() || !password.trim()) {
      setError('Ingresa tu usuario o correo y tu contraseña.');
      return;
    }
    setError(null);
    saveWebSession(sessionFromLoginIdentifier(identifier));
    router.push('/panel');
  };

  return (
    <div
      className="terracota-backdrop"
      style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}
    >
      <div style={{ padding: '16px 24px 0', position: 'relative', zIndex: 20 }}>
        <header className="nav-sticky anim-fade-up">
          <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <NumisLogoMark size={36} />
            <span style={{ fontWeight: 700, fontSize: 16 }}>Numis</span>
          </Link>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <ThemeToggle />
            <Link href="/panel" className="btn btn-secondary">
              Abrir cockpit demo
            </Link>
          </div>
        </header>
      </div>

      <main
        className="container"
        style={{
          flex: 1,
          display: 'grid',
          alignItems: 'center',
          paddingTop: 32,
          paddingBottom: 56,
          position: 'relative',
          zIndex: 1,
        }}
      >
        <div className="hero-grid">
          {/* Left: Editorial Vault Showcase */}
          <div className="anim-fade-up" style={{ display: 'grid', gap: 18 }}>
            <span
              className="pill"
              style={{
                justifySelf: 'start',
                background: 'var(--primary-soft)',
                color: 'var(--primary)',
                border: '1px solid var(--border)',
              }}
            >
              ● Sincronizado con tu celular
            </span>

            <h1
              className="font-display"
              style={{
                margin: 0,
                fontSize: 'clamp(2.2rem, 4vw, 3.3rem)',
                lineHeight: 1.06,
                letterSpacing: '-0.03em',
              }}
            >
              Tu plata cifrada en el bolsillo,{' '}
              <span style={{ color: 'var(--primary)' }}>clara en pantalla grande.</span>
            </h1>

            <p style={{ margin: 0, fontSize: 15, color: 'var(--ink-muted)', lineHeight: 1.6, maxWidth: 460 }}>
              Inicia sesión con tu mismo usuario de Numis para explorar reportes, metas con plan de
              ahorro y exportar tus movimientos en CSV.
            </p>

            <div className="stats-3" style={{ maxWidth: 480 }}>
              <SpotlightCard style={{ padding: 14 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--primary)' }}>LOCAL</div>
                <div style={{ fontWeight: 700, fontSize: 15, marginTop: 4 }}>SQLCipher</div>
              </SpotlightCard>
              <SpotlightCard style={{ padding: 14 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--income)' }}>PRIVADO</div>
                <div style={{ fontWeight: 700, fontSize: 15, marginTop: 4 }}>Modo bolsillo</div>
              </SpotlightCard>
              <SpotlightCard style={{ padding: 14 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--ink-muted)' }}>EXCEL</div>
                <div style={{ fontWeight: 700, fontSize: 15, marginTop: 4 }}>CSV en 1 clic</div>
              </SpotlightCard>
            </div>
          </div>

          {/* Right: BorderBeam Login Card */}
          <div
            className="card anim-scale-in"
            style={{
              position: 'relative',
              width: '100%',
              maxWidth: 440,
              justifySelf: 'center',
              padding: 32,
              boxShadow: 'var(--shadow-hero)',
              display: 'grid',
              gap: 20,
            }}
          >

            <div style={{ display: 'grid', gap: 6 }}>
              <h2 className="font-display" style={{ margin: 0, fontSize: 28, letterSpacing: '-0.02em' }}>
                Entrar a Numis Web
              </h2>
              <p style={{ margin: 0, fontSize: 14, color: 'var(--ink-muted)' }}>
                Usa tu cuenta de la app móvil
              </p>
            </div>

            <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 14 }}>
              <label style={{ display: 'grid', gap: 6 }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink-muted)' }}>
                  Usuario o correo
                </span>
                <input
                  className="input"
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="@marlon o correo@ejemplo.com"
                  autoComplete="username"
                />
              </label>

              <label style={{ display: 'grid', gap: 6 }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink-muted)' }}>
                  Contraseña
                </span>
                <input
                  className="input"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                />
              </label>

              {error ? (
                <div style={{ fontSize: 13, color: 'var(--danger)', fontWeight: 600 }}>{error}</div>
              ) : null}

              <button
                type="submit"
                className="btn btn-primary"
                style={{ padding: '14px 18px', marginTop: 4 }}
              >
                Entrar →
              </button>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: 13,
                  color: 'var(--ink-muted)',
                  paddingTop: 2,
                }}
              >
                <Link href="/recuperar" style={{ color: 'var(--ink-muted)' }}>
                  ¿Olvidaste tu clave?
                </Link>
                <Link href="/registro" style={{ color: 'var(--primary)', fontWeight: 600 }}>
                  Crear cuenta
                </Link>
              </div>
            </form>

            <div
              style={{
                background: 'var(--surface-2)',
                borderRadius: 14,
                padding: 12,
                fontSize: 12,
                color: 'var(--ink-muted)',
                lineHeight: 1.5,
              }}
            >
              Vista previa de diseño (D): entra con cualquier dato o abre el{' '}
              <Link href="/panel" style={{ color: 'var(--primary)', fontWeight: 600 }}>
                cockpit demo
              </Link>
              . El login real se conecta con los endpoints de L en la Fase 7.
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
