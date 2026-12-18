'use client';

import { PRIVACY_POLICY_VERSION } from '@numis/shared';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import React, { useState } from 'react';

import { WebAuthShell } from '@/components/web/WebAuthShell';

export default function WebSignupPage() {
  const router = useRouter();
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim() || !username.trim() || !email.trim() || !password) {
      setError('Completa todos los campos para crear tu cuenta.');
      return;
    }
    if (!acceptedPrivacy) {
      setError('Debes aceptar la política de privacidad para continuar.');
      return;
    }

    setError(null);
    setSending(true);
    try {
      const cleanUsername = username.trim().replace(/^@/, '').toLowerCase();
      const signupRes = await fetch('/api/v1/auth/signup', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          displayName: displayName.trim(),
          username: cleanUsername,
          email: email.trim(),
          password,
          acceptedPolicyVersion: PRIVACY_POLICY_VERSION,
        }),
      });
      if (!signupRes.ok) {
        const body = (await signupRes.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        setError(body?.error?.message ?? 'No pudimos crear tu cuenta. Revisa tus datos.');
        return;
      }

      const sessionRes = await fetch('/api/v1/web/session', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ identifier: cleanUsername, password }),
      });
      router.push(sessionRes.ok ? '/panel' : '/login');
    } catch {
      setError('Sin conexión. Revisa tu internet e intenta de nuevo.');
    } finally {
      setSending(false);
    }
  };

  return (
    <WebAuthShell
      badge="Cuenta gratuita"
      headline="Empieza tu libreta en segundos"
      description="Usa esta misma cuenta en la web y en tu celular para llevar el control de tu plata sin enredos."
      highlights={[
        'Sin publicidad ni venta de tus datos',
        'Puedes descargar tus movimientos cuando quieras',
        'Elimina tu cuenta en cualquier momento desde Ajustes',
      ]}
      topActionHref="/login"
      topActionLabel="Ya tengo cuenta"
    >
      <h2 className="font-display" style={{ margin: 0, fontSize: 22 }}>
        Crea tu cuenta
      </h2>

      <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 13 }}>
        <label style={{ display: 'grid', gap: 6 }}>
          <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--ink-muted)' }}>
            ¿Cómo te llamamos?
          </span>
          <input
            className="input"
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Tu nombre o apodo"
            autoComplete="name"
          />
        </label>

        <label style={{ display: 'grid', gap: 6 }}>
          <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--ink-muted)' }}>
            Tu @usuario único
          </span>
          <input
            className="input"
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="tu.usuario"
            autoComplete="username"
          />
        </label>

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

        <label style={{ display: 'grid', gap: 6 }}>
          <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--ink-muted)' }}>
            Contraseña (mín. 8 caracteres, letra y número)
          </span>
          <input
            className="input"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            autoComplete="new-password"
          />
        </label>

        <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: 13, color: 'var(--ink-muted)' }}>
          <input
            type="checkbox"
            checked={acceptedPrivacy}
            onChange={(e) => setAcceptedPrivacy(e.target.checked)}
            style={{ marginTop: 3 }}
          />
          <span>
            Acepto la{' '}
            <Link href="/privacidad" style={{ color: 'var(--primary)', fontWeight: 600 }}>
              política de privacidad
            </Link>
            .
          </span>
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
          {sending ? 'Creando cuenta…' : 'Crear mi Numis'}
        </button>
      </form>
    </WebAuthShell>
  );
}
