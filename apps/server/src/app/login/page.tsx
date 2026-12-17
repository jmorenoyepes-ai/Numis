'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import React, { useState } from 'react';

import { NumisLogoMark, ThemeToggle } from '@/components/web/NumisBrand';

export default function WebLoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const [sending, setSending] = useState(false);

  // HU-70: same account as the phone; the session stays in httpOnly cookies.
  const handleSubmit = async (e: React.FormEvent) => {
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
    <div
      className="terracota-backdrop"
      style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}
    >
      <div style={{ padding: '16px 24px 0' }}>
        <header className="n-material n-nav anim-fade-up">
          <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <NumisLogoMark size={36} />
            <span style={{ fontWeight: 700, fontSize: 16 }}>Numis</span>
          </Link>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <ThemeToggle />
            <Link href="/panel" className="n-btn n-btn-secondary">
              Ver demo sin clave
            </Link>
          </div>
        </header>
      </div>

      <main
        className="container"
        style={{
          flex: 1,
          display: 'grid',
          placeItems: 'center',
          paddingTop: 32,
          paddingBottom: 48,
        }}
      >
        <div
          className="n-card anim-scale-in"
          style={{
            width: '100%',
            maxWidth: 440,
            padding: 32,
            boxShadow: 'var(--shadow-hero)',
            display: 'grid',
            gap: 20,
          }}
        >
          <div style={{ display: 'grid', gap: 6 }}>
            <span
              className="pill"
              style={{
                justifySelf: 'start',
                background: 'var(--primary-soft)',
                color: 'var(--primary)',
              }}
            >
              Acceso Web · Fase 7
            </span>
            <h1
              className="n-display"
              style={{ margin: 0, fontSize: 30, letterSpacing: '-0.02em' }}
            >
              Bienvenido de vuelta
            </h1>
            <p style={{ margin: 0, fontSize: 14, color: 'var(--ink-muted)', lineHeight: 1.5 }}>
              Usa la misma cuenta de tu celular para consultar tus reportes, metas y exportar tus
              movimientos.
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
              className="n-btn n-btn-primary"
              style={{ padding: '14px 18px', marginTop: 4 }}
              disabled={sending}
            >
              {sending ? 'Entrando…' : 'Entrar al panel'}
            </button>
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
            ¿Solo quieres mirar? Abre el{' '}
            <Link href="/panel" style={{ color: 'var(--primary)', fontWeight: 600 }}>
              panel demo
            </Link>{' '}
            con datos de ejemplo.
          </div>
        </div>
      </main>
    </div>
  );
}
