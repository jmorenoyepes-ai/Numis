'use client';

import Link from 'next/link';
import React from 'react';

/** Pie de la portada. */
export function LandingFooter({ onDownload }: { onDownload(): void }) {
  return (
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
          onClick={() => onDownload()}
          style={{
            background: 'none',
            border: 'none',
            padding: 0,
            color: 'var(--primary)',
            fontWeight: 600,
            cursor: 'pointer',
            fontSize: 13,
          }}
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
  );
}
