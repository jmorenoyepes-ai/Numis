'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import React, { useState } from 'react';

import { QrQuickLogin, type QrAuthState } from '@/components/web/QrQuickLogin';
import { WebAuthShell } from '@/components/web/WebAuthShell';

export default function WebLoginPage() {
  const router = useRouter();
  const [authTab, setAuthTab] = useState<'password' | 'qr'>('password');
  const [qrState, setQrState] = useState<QrAuthState>('qr_ready');
  const [qrSeed, setQrSeed] = useState(1);
  const [confirmLoading, setConfirmLoading] = useState(false);

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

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
    <WebAuthShell
      badge="Tu misma cuenta del celular"
      headline="Bienvenido de vuelta a tu libreta"
      description="Entra con tu usuario y clave, o escanea el código QR desde la app en tu celular."
      highlights={[
        'Tus bolsillos, metas y movimientos siempre al día',
        'Confirmación obligatoria antes de entrar con QR',
        'Tus datos se mantienen cifrados y sincronizados',
      ]}
      topActionHref="/registro"
      topActionLabel="Crear cuenta"
    >
      <div
        style={{
          display: 'flex',
          background: 'var(--surface-2)',
          borderRadius: 14,
          padding: 4,
          gap: 4,
        }}
      >
        <button
          type="button"
          onClick={() => setAuthTab('password')}
          className={authTab === 'password' ? 'btn btn-primary' : 'btn btn-ghost'}
          style={{ flex: 1, padding: '8px 12px', fontSize: 13 }}
        >
          Usuario y clave
        </button>
        <button
          type="button"
          onClick={() => setAuthTab('qr')}
          className={authTab === 'qr' ? 'btn btn-primary' : 'btn btn-ghost'}
          style={{ flex: 1, padding: '8px 12px', fontSize: 13 }}
        >
          Con código QR
        </button>
      </div>

      {authTab === 'qr' ? (
        <div style={{ display: 'grid', gap: 12 }}>
          <QrQuickLogin
            compact
            state={qrState}
            qrPayload={`numis://qr?c=A74${qrSeed}`}
            confirmLoading={confirmLoading}
            onConfirm={() => {
              setConfirmLoading(true);
              setTimeout(() => {
                setConfirmLoading(false);
                setQrState('confirmed');
              }, 500);
            }}
            onCancel={() => setQrState('cancelled')}
            onRefreshQr={() => {
              setQrSeed((s) => s + 1);
              setQrState('qr_ready');
            }}
            onFallbackLogin={() => setAuthTab('password')}
          />
          {qrState === 'qr_ready' ? (
            <button
              type="button"
              onClick={() => setQrState('awaiting_confirmation')}
              className="btn btn-ghost"
              style={{ justifySelf: 'end', padding: '4px 8px', fontSize: 12 }}
            >
              Probar confirmación
            </button>
          ) : null}
        </div>
      ) : (
        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 14 }}>
          <label style={{ display: 'grid', gap: 6 }}>
            <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--ink-muted)' }}>
              Usuario o correo
            </span>
            <input
              className="input"
              type="text"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="tu.usuario o correo@ejemplo.com"
              autoComplete="username"
            />
          </label>

          <label style={{ display: 'grid', gap: 6 }}>
            <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--ink-muted)' }}>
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
            <div style={{ fontSize: 13, color: 'var(--danger)', fontWeight: 500 }}>{error}</div>
          ) : null}

          <button
            type="submit"
            className="btn btn-primary"
            style={{ padding: '13px 18px', marginTop: 4 }}
            disabled={sending}
          >
            {sending ? 'Entrando…' : 'Entrar al panel'}
          </button>
        </form>
      )}

      <div
        style={{
          borderTop: '1px solid var(--border)',
          paddingTop: 14,
          display: 'flex',
          justifyContent: 'space-between',
          gap: 12,
          fontSize: 13,
          flexWrap: 'wrap',
        }}
      >
        <Link href="/recuperar" style={{ color: 'var(--ink-muted)', fontWeight: 500 }}>
          ¿Olvidaste tu contraseña?
        </Link>
        <Link href="/registro" style={{ color: 'var(--primary)', fontWeight: 600 }}>
          Crear cuenta nueva
        </Link>
      </div>
    </WebAuthShell>
  );
}
