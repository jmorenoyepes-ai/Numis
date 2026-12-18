'use client';

import React, { useState } from 'react';

import { WebAuthShell } from '@/components/web/WebAuthShell';

export default function WebRecoverPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setError('Escribe tu correo electrónico.');
      return;
    }
    setError(null);
    setSending(true);
    try {
      const response = await fetch('/api/v1/auth/recover', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        setError(body?.error?.message ?? 'No pudimos enviar el correo. Intenta de nuevo.');
        return;
      }
      setSent(true);
    } catch {
      setError('Sin conexión. Revisa tu internet e intenta de nuevo.');
    } finally {
      setSending(false);
    }
  };

  return (
    <WebAuthShell
      badge="Recuperación"
      headline="Recupera el acceso a tu cuenta"
      description="Te enviaremos un enlace seguro a tu correo para que elijas una nueva contraseña y vuelvas a entrar."
      highlights={[
        'Tus movimientos y metas siguen intactos',
        'El enlace expira automáticamente por seguridad',
      ]}
      topActionHref="/login"
      topActionLabel="Volver a entrar"
    >
      <h2 className="font-display" style={{ margin: 0, fontSize: 22 }}>
        Ingresa tu correo
      </h2>

      {sent ? (
        <div
          style={{
            background: 'var(--income-soft)',
            color: 'var(--income)',
            padding: 16,
            borderRadius: 14,
            fontSize: 14,
            fontWeight: 500,
            lineHeight: 1.5,
          }}
        >
          Si ese correo está registrado, ya te enviamos las instrucciones. Revisa tu bandeja de
          entrada.
        </div>
      ) : (
        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 14 }}>
          <label style={{ display: 'grid', gap: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--ink-muted)' }}>
              Correo electrónico
            </span>
            <input
              className="input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="correo@ejemplo.com"
              autoComplete="email"
            />
          </label>

          {error ? (
            <div style={{ fontSize: 13, color: 'var(--danger)', fontWeight: 500 }}>{error}</div>
          ) : null}

          <button
            type="submit"
            className="btn btn-primary"
            style={{ padding: '13px 18px', marginTop: 4 }}
            disabled={sending}
          >
            {sending ? 'Enviando…' : 'Enviar enlace'}
          </button>
        </form>
      )}
    </WebAuthShell>
  );
}
