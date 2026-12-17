'use client';

import Link from 'next/link';
import React from 'react';

import { BorderBeamOverlay, NumberTicker } from '@/components/web/MotionPrimitives';
import { NumisLogoMark, ThemeToggle } from '@/components/web/NumisBrand';

export default function LandingPage() {
  return (
    <div
      className="terracota-backdrop dot-grid-bg"
      style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}
    >
      {/* Minimal Top Bar */}
      <div style={{ padding: '16px 24px 0', position: 'relative', zIndex: 20 }}>
        <header className="nav-sticky anim-fade-up" style={{ maxWidth: 980 }}>
          <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <NumisLogoMark size={36} />
            <span style={{ fontWeight: 700, fontSize: 16, letterSpacing: '-0.02em' }}>Numis</span>
          </Link>

          <nav style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ThemeToggle />
            <Link href="/login" className="btn btn-ghost">
              Entrar
            </Link>
            <Link href="/registro" className="btn btn-primary">
              Crear cuenta
            </Link>
          </nav>
        </header>
      </div>

      {/* Breathable, Animated Hero — Zero Information Overload */}
      <main
        className="container"
        style={{
          maxWidth: 980,
          paddingTop: 40,
          paddingBottom: 56,
          position: 'relative',
          zIndex: 1,
        }}
      >
        <section className="hero-grid" style={{ alignItems: 'center', gap: 48 }}>
          {/* Left: Clean copy + 2 clear CTAs */}
          <div style={{ display: 'grid', gap: 20 }}>
            <span
              className="pill anim-fade-up"
              style={{
                ['--delay' as string]: '40ms',
                justifySelf: 'start',
                background: 'var(--primary-soft)',
                color: 'var(--primary)',
                border: '1px solid var(--border)',
              }}
            >
              ● Offline-first · iPhone, Android y Web
            </span>

            <h1
              className="font-display anim-fade-up"
              style={{
                ['--delay' as string]: '100ms',
                margin: 0,
                fontSize: 'clamp(2.6rem, 5vw, 4.1rem)',
                lineHeight: 1.03,
                letterSpacing: '-0.03em',
                fontWeight: 600,
              }}
            >
              Tu plata,{' '}
              <span style={{ color: 'var(--primary)' }}>sin enredos.</span>
            </h1>

            <p
              className="anim-fade-up"
              style={{
                ['--delay' as string]: '170ms',
                margin: 0,
                fontSize: 18,
                lineHeight: 1.55,
                color: 'var(--ink-muted)',
                maxWidth: 420,
              }}
            >
              Pagas, abres, anotas. Listo. Controla tus gastos y metas en segundos, con o sin
              internet.
            </p>

            <div
              className="anim-fade-up"
              style={{
                ['--delay' as string]: '240ms',
                display: 'flex',
                gap: 12,
                flexWrap: 'wrap',
                paddingTop: 6,
              }}
            >
              <Link
                href="/registro"
                className="btn btn-primary"
                style={{ padding: '15px 26px', fontSize: 15 }}
              >
                Crear cuenta →
              </Link>
              <Link
                href="/login"
                className="btn btn-secondary"
                style={{ padding: '15px 24px', fontSize: 15 }}
              >
                Ya tengo cuenta
              </Link>
            </div>
          </div>

          {/* Right: Kinetic Visual Showcase (Animated, Light, Playful — Not Dense) */}
          <div
            className="anim-scale-in"
            style={{
              ['--delay' as string]: '160ms',
              position: 'relative',
              display: 'grid',
              placeItems: 'center',
              minHeight: 360,
            }}
          >
            {/* Soft Ambient Glow */}
            <div
              aria-hidden="true"
              style={{
                position: 'absolute',
                width: 300,
                height: 300,
                borderRadius: '50%',
                background: 'radial-gradient(circle, var(--primary-soft) 0%, transparent 70%)',
                filter: 'blur(20px)',
                opacity: 0.9,
              }}
            />

            {/* Main Floating Showcase Card */}
            <div
              className="card anim-float"
              style={{
                position: 'relative',
                width: '100%',
                maxWidth: 360,
                padding: 28,
                boxShadow: 'var(--shadow-hero)',
                display: 'grid',
                gap: 20,
              }}
            >
              <BorderBeamOverlay />

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <NumisLogoMark size={44} />
                <span
                  className="pill"
                  style={{ background: 'var(--income-soft)', color: 'var(--income)' }}
                >
                  ● Listo en 3 seg
                </span>
              </div>

              {/* Animated Ring + Visual Number */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
                <svg width={76} height={76} viewBox="0 0 76 76" aria-hidden="true">
                  <circle
                    cx="38"
                    cy="38"
                    r="30"
                    fill="none"
                    stroke="var(--surface-2)"
                    strokeWidth="8"
                  />
                  <circle
                    cx="38"
                    cy="38"
                    r="30"
                    fill="none"
                    stroke="var(--primary)"
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={188.5}
                    strokeDashoffset={52}
                    transform="rotate(-90 38 38)"
                  />
                </svg>

                <div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--ink-muted)' }}>
                    Disponible hoy
                  </div>
                  <div className="font-display tabular-nums" style={{ fontSize: 30, fontWeight: 600 }}>
                    <NumberTicker value={48500} prefix="$ " formatCop durationMs={1000} />
                  </div>
                </div>
              </div>

              {/* Minimal visual goal bar */}
              <div
                style={{
                  background: 'var(--surface-2)',
                  borderRadius: 16,
                  padding: 14,
                  display: 'grid',
                  gap: 8,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 600 }}>
                  <span>Meta · Viaje</span>
                  <span style={{ color: 'var(--income)' }}>+ Redondeo</span>
                </div>
                <div style={{ height: 8, borderRadius: 999, background: 'var(--border)', overflow: 'hidden' }}>
                  <div
                    className="anim-progress"
                    style={{
                      width: '68%',
                      height: '100%',
                      borderRadius: 999,
                      background: 'var(--income)',
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Subtle floating satellite pill */}
            <div
              className="card anim-fade-up"
              style={{
                ['--delay' as string]: '360ms',
                position: 'absolute',
                bottom: 6,
                right: 4,
                padding: '10px 16px',
                borderRadius: 999,
                fontSize: 12,
                fontWeight: 700,
                boxShadow: 'var(--shadow-card)',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <span style={{ color: 'var(--income)' }}>✓</span>
              <span>Funciona sin internet</span>
            </div>
          </div>
        </section>
      </main>

      <footer
        className="container"
        style={{
          maxWidth: 980,
          paddingBottom: 24,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: 12,
          color: 'var(--ink-muted)',
          position: 'relative',
          zIndex: 1,
        }}
      >
        <span>Numis · Finanzas personales</span>
        <span>Tus datos cifrados en tu dispositivo</span>
      </footer>
    </div>
  );
}
