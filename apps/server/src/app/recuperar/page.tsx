'use client';

import Link from 'next/link';
import React, { useState } from 'react';

import { BorderBeamOverlay } from '@/components/web/MotionPrimitives';
import { NumisLogoMark, ThemeToggle } from '@/components/web/NumisBrand';

export default function WebRecoverPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.includes('@')) {
      setError('Ingresa un correo válido.');
      return;
    }
    setError(null);
    setSent(true);
  };

  return (
    <div
      className="terracota-backdrop dot-grid-bg"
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
            <Link href="/login" className="btn btn-secondary">
              Volver a entrar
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
          paddingBottom: 56,
          position: 'relative',
          zIndex: 1,
        }}
      >
        <div
          className="card anim-scale-in"
          style={{
            position: 'relative',
            width: '100%',
            maxWidth: 420,
            padding: 32,
            boxShadow: 'var(--shadow-hero)',
            display: 'grid',
            gap: 18,
          }}
        >
          <BorderBeamOverlay />
          <h1 className="font-display" style={{ margin: 0, fontSize: 26 }}>
            Recuperar contraseña
          </h1>

          {sent ? (
            <div style={{ display: 'grid', gap: 14 }}>
              <div
                style={{
                  background: 'var(--income-soft)',
                  color: 'var(--income)',
                  borderRadius: 14,
                  padding: 14,
                  fontSize: 14,
                  fontWeight: 600,
                }}
              >
                Si existe una cuenta con {email}, te enviaremos un enlace para restablecer tu clave.
              </div>
              <Link href="/login" className="btn btn-primary" style={{ padding: '14px 18px' }}>
                Volver a iniciar sesión
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 14 }}>
              <p style={{ margin: 0, fontSize: 14, color: 'var(--ink-muted)', lineHeight: 1.5 }}>
                Escribe el correo con el que creaste tu cuenta de Numis.
              </p>
              <input
                className="input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tu@correo.com"
              />
              {error ? (
                <div style={{ fontSize: 13, color: 'var(--danger)', fontWeight: 600 }}>{error}</div>
              ) : null}
              <button type="submit" className="btn btn-primary" style={{ padding: '14px 18px' }}>
                Enviar enlace
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
