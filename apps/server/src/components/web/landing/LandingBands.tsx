'use client';

import Link from 'next/link';
import React, { useState } from 'react';

import { ScrollReveal } from '@/components/web/ScrollReveal';
import { Tilt3DCard } from '@/components/web/Tilt3DCard';
import { FEATURES } from './landingData';

/** Bandas de la portada bajo el inicio rápido: bolsillos, privacidad, funciones y cierre. */
export function LandingBands({ onDownload }: { onDownload(): void }) {
  const [privacyBlur, setPrivacyBlur] = useState(false);
  return (
    <>
      {/* Scroll Reveal Band 2: Bolsillos y Presupuestos */}
      <ScrollReveal>
        <section style={{ display: 'grid', gap: 20 }}>
          <div className="hero-grid" style={{ alignItems: 'center' }}>
            <Tilt3DCard style={{ padding: 22, boxShadow: 'var(--shadow-hero)' }}>
              <div style={{ display: 'grid', gap: 12 }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--primary)' }}>
                    BOLSILLOS Y PRESUPUESTOS
                  </span>
                  <span
                    className="pill"
                    style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}
                  >
                    Sin regaños
                  </span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                  {['Efectivo', 'Banco', 'Billetera'].map((name) => (
                    <div
                      key={name}
                      style={{
                        background: 'var(--surface-2)',
                        borderRadius: 12,
                        padding: '10px 8px',
                        textAlign: 'center',
                        fontSize: 12,
                        fontWeight: 600,
                      }}
                    >
                      {name}
                    </div>
                  ))}
                </div>
                <div
                  style={{
                    background: 'var(--surface-2)',
                    borderRadius: 14,
                    padding: 14,
                    display: 'grid',
                    gap: 8,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                    <span style={{ fontWeight: 500 }}>Comida este mes</span>
                    <span
                      className="tabular-nums"
                      style={{ color: 'var(--warning)', fontWeight: 600 }}
                    >
                      80 %
                    </span>
                  </div>
                  <div
                    style={{
                      height: 8,
                      borderRadius: 999,
                      background: 'var(--border)',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        width: '80%',
                        height: '100%',
                        borderRadius: 999,
                        background: 'var(--warning)',
                      }}
                    />
                  </div>
                  <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                    &ldquo;Pilas: ya vas en el 80 % de lo de Comida este mes&rdquo;
                  </span>
                </div>
              </div>
            </Tilt3DCard>

            <div style={{ display: 'grid', gap: 12 }}>
              <span
                style={{
                  fontSize: 12,
                  fontWeight: 600,
                  color: 'var(--income)',
                  letterSpacing: '0.05em',
                }}
              >
                ORDEN SIN ESTRÉS
              </span>
              <h2
                className="font-display"
                style={{ margin: 0, fontSize: 'clamp(1.5rem, 2.8vw, 2.1rem)' }}
              >
                Tus bolsillos claros y avisos a tiempo
              </h2>
              <p style={{ margin: 0, fontSize: 15, color: 'var(--ink-muted)', lineHeight: 1.6 }}>
                Separa efectivo, cuenta bancaria o billetera digital, define topes suaves por
                categoría y recibe avisos amables antes de pasarte.
              </p>
            </div>
          </div>
        </section>
      </ScrollReveal>

      {/* Scroll Reveal Band: Privacy & Mobile Controls */}
      <ScrollReveal>
        <section className="ledger-band" style={{ padding: '42px 0' }}>
          <div className="hero-grid" style={{ alignItems: 'center' }}>
            <div style={{ display: 'grid', gap: 12 }}>
              <span
                style={{
                  fontSize: 12,
                  fontWeight: 600,
                  color: 'var(--primary)',
                  letterSpacing: '0.05em',
                }}
              >
                PRIVACIDAD Y CONTROL
              </span>
              <h2
                className="font-display"
                style={{ margin: 0, fontSize: 'clamp(1.5rem, 2.8vw, 2.1rem)' }}
              >
                Oculta tus montos cuando estés acompañado
              </h2>
              <p style={{ margin: 0, fontSize: 15, color: 'var(--ink-muted)', lineHeight: 1.6 }}>
                Activa el modo privado con un toque, protege la app con huella o rostro y lleva tu
                libreta financiera sin publicidad.
              </p>
            </div>

            <Tilt3DCard style={{ padding: 22, boxShadow: 'var(--shadow-hero)' }}>
              <div style={{ display: 'grid', gap: 12 }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <span style={{ fontWeight: 600, fontSize: 14 }}>Vista privada</span>
                  <button
                    type="button"
                    onClick={() => setPrivacyBlur((v) => !v)}
                    className="btn btn-secondary"
                    style={{ padding: '6px 12px', fontSize: 12 }}
                  >
                    {privacyBlur ? 'Mostrar' : 'Ocultar'}
                  </button>
                </div>
                <div
                  style={{
                    background: 'var(--surface-2)',
                    borderRadius: 14,
                    padding: 14,
                    display: 'grid',
                    gap: 8,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                    <span style={{ color: 'var(--ink-muted)' }}>Efectivo</span>
                    <span className="tabular-nums" style={{ fontWeight: 600 }}>
                      {privacyBlur ? '$ ••••••' : '$ 120.000'}
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                    <span style={{ color: 'var(--ink-muted)' }}>Meta de ahorro</span>
                    <span
                      className="tabular-nums"
                      style={{ fontWeight: 600, color: 'var(--income)' }}
                    >
                      {privacyBlur ? '$ ••••••' : '$ 450.000'}
                    </span>
                  </div>
                </div>
              </div>
            </Tilt3DCard>
          </div>
        </section>
      </ScrollReveal>

      {/* Lo que puedes hacer con Numis */}
      <ScrollReveal>
        <section style={{ display: 'grid', gap: 22 }}>
          <div style={{ display: 'grid', gap: 8, maxWidth: 620 }}>
            <span
              style={{
                fontSize: 12,
                fontWeight: 600,
                color: 'var(--primary)',
                letterSpacing: '0.05em',
              }}
            >
              HECHA PARA EL DÍA A DÍA
            </span>
            <h2
              className="font-display"
              style={{ margin: 0, fontSize: 'clamp(1.5rem, 2.8vw, 2.1rem)' }}
            >
              Menos cuentas en la cabeza, más plata en tus metas
            </h2>
          </div>
          <div className="feature-grid">
            {FEATURES.map((f) => (
              <div
                key={f.title}
                className="card"
                style={{ display: 'grid', gap: 10, alignContent: 'start' }}
              >
                <span className="feature-icon" aria-hidden="true">
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d={f.icon} />
                  </svg>
                </span>
                <span style={{ fontWeight: 600, fontSize: 15 }}>{f.title}</span>
                <span style={{ fontSize: 13, lineHeight: 1.55, color: 'var(--ink-muted)' }}>
                  {f.text}
                </span>
              </div>
            ))}
          </div>
        </section>
      </ScrollReveal>

      {/* Cierre: llamado a la acción */}
      <ScrollReveal>
        <section className="cta-band">
          <div style={{ display: 'grid', gap: 6, maxWidth: 520 }}>
            <h2
              className="font-display"
              style={{ margin: 0, fontSize: 'clamp(1.3rem, 2.4vw, 1.75rem)' }}
            >
              Empieza hoy a ver tu plata clara
            </h2>
            <span style={{ fontSize: 14, opacity: 0.88, lineHeight: 1.5 }}>
              Crea tu cuenta en un minuto y usa la misma en el celular y en la web.
            </span>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <Link href="/registro" className="btn btn-light">
              Crear cuenta
            </Link>
            <button type="button" onClick={() => onDownload()} className="btn btn-outline-light">
              Descargar app
            </button>
          </div>
        </section>
      </ScrollReveal>
    </>
  );
}
