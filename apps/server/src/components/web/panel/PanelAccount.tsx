'use client';

import type { Profile } from '@numis/shared';
import Link from 'next/link';
import React, { useState } from 'react';

interface PanelAccountProps {
  profile: Profile | null;
}

/** Pestaña "Cuenta" del panel: sesión, política de privacidad y cambiar contraseña (HU-62). */
export function PanelAccount({ profile }: PanelAccountProps) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setError(null);
    if (!currentPassword || !newPassword) {
      setError('Completa tu contraseña actual y la nueva.');
      return;
    }
    setSending(true);
    try {
      const response = await fetch('/api/v1/me/password', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        setError(body?.error?.message ?? 'No se pudo cambiar la contraseña.');
        return;
      }
      setCurrentPassword('');
      setNewPassword('');
      setMessage('Listo, tu contraseña quedó actualizada.');
    } catch {
      setError('Sin conexión. Intenta de nuevo.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 18 }}>
      <div
        className="card anim-fade-up"
        style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 12 }}
      >
        <h2 className="font-display" style={{ margin: 0, fontSize: 22 }}>
          Tu cuenta
        </h2>
        <p style={{ fontSize: 14, color: 'var(--ink-muted)', margin: 0, overflowWrap: 'anywhere' }}>
          {profile
            ? `Sesión iniciada como ${profile.display_name} (@${profile.username}).`
            : 'Sesión iniciada.'}
        </p>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Link href="/privacidad" className="btn btn-secondary">
            Leer política de privacidad
          </Link>
        </div>
      </div>

      <form
        onSubmit={handleChangePassword}
        className="card anim-fade-up"
        style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 12, maxWidth: 460 }}
      >
        <h3 className="font-display" style={{ margin: 0, fontSize: 18 }}>
          Cambiar contraseña
        </h3>
        <input
          className="input"
          type="password"
          autoComplete="current-password"
          aria-label="Contraseña actual"
          placeholder="Contraseña actual"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
        />
        <input
          className="input"
          type="password"
          autoComplete="new-password"
          aria-label="Nueva contraseña"
          placeholder="Nueva contraseña (mín. 8 caracteres, letra y número)"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
        />
        {error ? (
          <div role="alert" style={{ fontSize: 13, color: 'var(--danger)', fontWeight: 600 }}>
            {error}
          </div>
        ) : null}
        {message ? (
          <div role="status" style={{ fontSize: 13, color: 'var(--income)', fontWeight: 600 }}>
            {message}
          </div>
        ) : null}
        <button type="submit" className="btn btn-primary" disabled={sending}>
          {sending ? 'Actualizando…' : 'Actualizar contraseña'}
        </button>
      </form>
    </div>
  );
}
