'use client';

import Link from 'next/link';
import React from 'react';

import {
  BorderBeamOverlay,
  Magnet,
  WordRotate,
} from '@/components/web/MotionPrimitives';
import { NumisLogoMark, ThemeToggle } from '@/components/web/NumisBrand';

const ROTATING_WORDS = ['enredos.', 'excel.', 'complicaciones.', 'límites.'] as const;

export default function LandingPage() {
  return (
    <div
      className="terracota-backdrop dot-grid-bg"
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Aurora Ambient Background (adapted from DavidHDev/react-bits) */}
      <div
        aria-hidden="true"
        className="aurora-blob"
        style={{
          position: 'fixed',
          top: '-18%',
          right: '-10%',
          width: 620,
          height: 620,
          borderRadius: '50%',
          background: 'radial-gradient(circle, var(--primary-soft) 0%, transparent 68%)',
          filter: 'blur(50px)',
          opacity: 0.75,
          pointerEvents: 'none',
          zIndex: 0,
        }}
      />
      <div
        aria-hidden="true"
        className="aurora-blob"
        style={{
          position: 'fixed',
          bottom: '-22%',
          left: '-12%',
          width: 540,
          height: 540,
          borderRadius: '50%',
          background: 'radial-gradient(circle, var(--income-soft) 0%, transparent 68%)',
          filter: 'blur(55px)',
          opacity: 0.7,
          pointerEvents: 'none',
          zIndex: 0,
          animationDelay: '-7s',
        }}
      />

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
            <Magnet strength={0.22}>
              <Link href="/registro" className="btn btn-primary btn-shimmer">
                Crear cuenta
              </Link>
            </Magnet>
          </nav>
        </header>
      </div>

      {/* Uncluttered, Kinetic Hero */}
      <main
        className="container"
        style={{
          maxWidth: 980,
          paddingTop: 32,
          paddingBottom: 48,
          position: 'relative',
          zIndex: 1,
        }}
      >
        <section className="hero-grid" style={{ alignItems: 'center', gap: 40 }}>
          {/* Left: WordRotate + 1-line pitch + Magnetic Shimmer CTAs */}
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
                lineHeight: 1.05,
                letterSpacing: '-0.03em',
                fontWeight: 600,
              }}
            >
              Tu plata, sin{' '}
              <span style={{ color: 'var(--primary)', display: 'inline-block', minWidth: 220 }}>
                <WordRotate words={ROTATING_WORDS} />
              </span>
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
              Pagas, abres, anotas. Listo. Tu libreta financiera personal, rápida y sin internet.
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
              <Magnet>
                <Link
                  href="/registro"
                  className="btn btn-primary btn-shimmer"
                  style={{ padding: '15px 26px', fontSize: 15 }}
                >
                  Crear cuenta →
                </Link>
              </Magnet>
              <Magnet strength={0.18}>
                <Link
                  href="/login"
                  className="btn btn-secondary"
                  style={{ padding: '15px 24px', fontSize: 15 }}
                >
                  Ya tengo cuenta
                </Link>
              </Magnet>
            </div>
          </div>

          {/* Right: OrbitingCircles Showcase (adapted from magicuidesign/magicui) */}
          <div
            className="anim-scale-in"
            style={{
              ['--delay' as string]: '160ms',
              display: 'grid',
              placeItems: 'center',
              padding: '12px 0',
            }}
          >
            <div className="orbit-ring">
              <div className="orbit-inner-ring" />

              {/* Center Numis Emblem with BorderBeam */}
              <div
                className="card"
                style={{
                  position: 'relative',
                  width: 112,
                  height: 112,
                  borderRadius: 32,
                  padding: 0,
                  display: 'grid',
                  placeItems: 'center',
                  boxShadow: 'var(--shadow-hero)',
                  zIndex: 2,
                }}
              >
                <BorderBeamOverlay />
                <NumisLogoMark size={72} />
              </div>

              {/* Outer Orbit Track */}
              <div className="orbit-track">
                <div className="orbit-node" style={{ top: -16, left: '50%', marginLeft: -52 }}>
                  <span
                    className="pill"
                    style={{
                      background: 'var(--surface)',
                      border: '1px solid var(--border)',
                      boxShadow: 'var(--shadow-card)',
                    }}
                  >
                    ⚡ 3 segundos
                  </span>
                </div>
                <div className="orbit-node" style={{ bottom: -16, left: '50%', marginLeft: -54 }}>
                  <span
                    className="pill"
                    style={{
                      background: 'var(--income-soft)',
                      color: 'var(--income)',
                      border: '1px solid var(--border)',
                      boxShadow: 'var(--shadow-card)',
                    }}
                  >
                    ● Sin internet
                  </span>
                </div>
              </div>

              {/* Inner Reverse Orbit Track */}
              <div className="orbit-track-reverse">
                <div className="orbit-node-reverse" style={{ top: '50%', left: -46, marginTop: -15 }}>
                  <span
                    className="pill"
                    style={{
                      background: 'var(--primary-soft)',
                      color: 'var(--primary)',
                      border: '1px solid var(--border)',
                      boxShadow: 'var(--shadow-card)',
                    }}
                  >
                    Redondeo
                  </span>
                </div>
                <div className="orbit-node-reverse" style={{ top: '50%', right: -48, marginTop: -15 }}>
                  <span
                    className="pill"
                    style={{
                      background: 'var(--surface)',
                      border: '1px solid var(--border)',
                      boxShadow: 'var(--shadow-card)',
                    }}
                  >
                    🔒 SQLCipher
                  </span>
                </div>
              </div>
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
        <span>Haz clic en cualquier lugar para ver chispas ✨</span>
      </footer>
    </div>
  );
}
