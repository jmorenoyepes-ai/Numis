'use client';

import Link from 'next/link';
import React from 'react';

import { NumisLogoMark, ThemeToggle } from './NumisBrand';

interface WebAuthShellProps {
  badge: string;
  headline: string;
  description: string;
  highlights: readonly string[];
  topActionHref: string;
  topActionLabel: string;
  children: React.ReactNode;
}

/**
 * Shared asymmetric split layout for `/login`, `/registro`, and `/recuperar`.
 * Keeps the editorial Terracota identity consistent across every entry flow.
 */
export function WebAuthShell({
  badge,
  headline,
  description,
  highlights,
  topActionHref,
  topActionLabel,
  children,
}: WebAuthShellProps) {
  return (
    <div
      className="terracota-backdrop"
      style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', paddingBottom: 48 }}
    >
      <div style={{ padding: '16px 24px 0' }}>
        <header className="nav-sticky anim-fade-up">
          <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <NumisLogoMark size={36} />
            <div>
              <div style={{ fontWeight: 600, fontSize: 16, letterSpacing: '-0.02em' }}>Numis</div>
              <div style={{ fontSize: 11, color: 'var(--ink-muted)' }}>Tus finanzas, claras</div>
            </div>
          </Link>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <ThemeToggle />
            <Link href={topActionHref} className="btn btn-secondary">
              {topActionLabel}
            </Link>
          </div>
        </header>
      </div>

      <main
        className="container"
        style={{ flex: 1, display: 'grid', alignItems: 'center', paddingTop: 36 }}
      >
        <div className="auth-split">
          {/* Left editorial column */}
          <div className="anim-fade-up" style={{ display: 'grid', gap: 18 }}>
            <span
              className="pill"
              style={{
                justifySelf: 'start',
                background: 'var(--primary-soft)',
                color: 'var(--primary)',
              }}
            >
              {badge}
            </span>
            <h1
              className="font-display"
              style={{
                margin: 0,
                fontSize: 'clamp(1.9rem, 3.2vw, 2.6rem)',
                lineHeight: 1.12,
              }}
            >
              {headline}
            </h1>
            <p style={{ margin: 0, fontSize: 15, color: 'var(--ink-muted)', lineHeight: 1.6 }}>
              {description}
            </p>
            <div
              style={{
                borderTop: '1px solid var(--border)',
                paddingTop: 16,
                display: 'grid',
                gap: 8,
                fontSize: 13,
                color: 'var(--ink-muted)',
              }}
            >
              {highlights.map((item) => (
                <span key={item}>✓ {item}</span>
              ))}
            </div>
          </div>

          {/* Right focused form/QR card */}
          <div
            className="card anim-scale-in"
            style={{
              padding: 28,
              boxShadow: 'var(--shadow-hero)',
              display: 'grid',
              gap: 18,
            }}
          >
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
