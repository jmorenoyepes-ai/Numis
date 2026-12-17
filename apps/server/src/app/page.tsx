'use client';

import Link from 'next/link';
import React, { useState } from 'react';

import { NumisLogoMark, ThemeToggle } from '@/components/web/NumisBrand';

const MINI_BARS = [
  { label: 'Lun', inc: 28, exp: 42 },
  { label: 'Mar', inc: 0, exp: 65 },
  { label: 'Mié', inc: 90, exp: 38 },
  { label: 'Jue', inc: 18, exp: 54 },
  { label: 'Vie', inc: 40, exp: 78 },
  { label: 'Sáb', inc: 22, exp: 50 },
  { label: 'Dom', inc: 12, exp: 26 },
];

export default function LandingPage() {
  const [hidden, setHidden] = useState(false);

  return (
    <div className="terracota-backdrop" style={{ paddingBottom: 72 }}>
      <div style={{ padding: '16px 24px 0' }}>
        <header className="nav-sticky anim-fade-up" style={{ ['--delay' as string]: '0ms' }}>
          <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <NumisLogoMark size={38} />
            <div>
              <div style={{ fontWeight: 700, fontSize: 16, letterSpacing: '-0.02em' }}>Numis</div>
              <div style={{ fontSize: 11, color: 'var(--ink-muted)' }}>Finanzas offline-first</div>
            </div>
          </Link>

          <nav style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <Link href="/panel" className="btn btn-ghost">
              Panel demo
            </Link>
            <ThemeToggle />
            <Link href="/login" className="btn btn-primary">
              Entrar al panel →
            </Link>
          </nav>
        </header>
      </div>

      <main className="container" style={{ paddingTop: 52 }}>
        {/* Hero */}
        <section className="hero-grid">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div
              className="pill anim-fade-up"
              style={{
                ['--delay' as string]: '60ms',
                alignSelf: 'flex-start',
                background: 'var(--primary-soft)',
                color: 'var(--primary)',
              }}
            >
              ● Tu plata, sin enredos ni hojas de cálculo
            </div>

            <h1
              className="font-display anim-fade-up"
              style={{
                ['--delay' as string]: '130ms',
                margin: 0,
                fontSize: 'clamp(2.4rem, 4.5vw, 3.8rem)',
                lineHeight: 1.06,
                letterSpacing: '-0.03em',
                fontWeight: 600,
              }}
            >
              Pagas, abres, anotas.{' '}
              <span style={{ color: 'var(--primary)' }}>Listo.</span>
            </h1>

            <p
              className="anim-fade-up"
              style={{
                ['--delay' as string]: '200ms',
                margin: 0,
                fontSize: 17,
                lineHeight: 1.6,
                color: 'var(--ink-muted)',
                maxWidth: 520,
              }}
            >
              Registra ingresos y gastos en 3 segundos desde tu celular aunque no tengas internet,
              y analiza tus reportes, metas y bolsillos desde la web con los mismos cálculos.
            </p>

            <div
              className="anim-fade-up"
              style={{
                ['--delay' as string]: '270ms',
                display: 'flex',
                gap: 12,
                flexWrap: 'wrap',
                paddingTop: 4,
              }}
            >
              <Link href="/panel" className="btn btn-primary" style={{ padding: '14px 22px', fontSize: 15 }}>
                Explorar panel interactivo →
              </Link>
              <Link href="/login" className="btn btn-secondary" style={{ padding: '14px 22px', fontSize: 15 }}>
                Iniciar sesión
              </Link>
            </div>

            <div
              className="anim-fade-up"
              style={{
                ['--delay' as string]: '340ms',
                display: 'flex',
                gap: 20,
                flexWrap: 'wrap',
                paddingTop: 8,
                fontSize: 13,
                color: 'var(--ink-muted)',
              }}
            >
              <span>✓ Cifrado local SQLCipher</span>
              <span>✓ Modo bolsillo privado</span>
              <span>✓ Exportación CSV en 1 clic</span>
            </div>
          </div>

          {/* Interactive floating hero preview */}
          <div className="anim-scale-in" style={{ ['--delay' as string]: '180ms' }}>
            <div
              className="card anim-float"
              style={{
                boxShadow: 'var(--shadow-hero)',
                padding: 26,
                display: 'flex',
                flexDirection: 'column',
                gap: 18,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ fontSize: 12, color: 'var(--ink-muted)', fontWeight: 600 }}>
                    Disponible hoy
                  </div>
                  <div
                    className="tabular-nums font-display"
                    style={{ fontSize: 34, fontWeight: 600, letterSpacing: '-0.03em' }}
                  >
                    {hidden ? '$ ••••••' : '$ 48.500'}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setHidden((v) => !v)}
                  className="btn btn-secondary"
                  style={{ padding: '8px 12px', fontSize: 12 }}
                >
                  {hidden ? 'Mostrar saldos' : 'Ocultar (ojito)'}
                </button>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 12,
                }}
              >
                <div
                  style={{
                    background: 'var(--income-soft)',
                    borderRadius: 16,
                    padding: 14,
                  }}
                >
                  <div style={{ fontSize: 12, color: 'var(--income)', fontWeight: 600 }}>
                    Ingresos mes
                  </div>
                  <div
                    className="tabular-nums"
                    style={{ fontSize: 18, fontWeight: 700, color: 'var(--income)', marginTop: 4 }}
                  >
                    {hidden ? '••••••' : '+$ 2.400.000'}
                  </div>
                </div>

                <div
                  style={{
                    background: 'var(--surface-2)',
                    borderRadius: 16,
                    padding: 14,
                  }}
                >
                  <div style={{ fontSize: 12, color: 'var(--ink-muted)', fontWeight: 600 }}>
                    Gastos mes
                  </div>
                  <div className="tabular-nums" style={{ fontSize: 18, fontWeight: 700, marginTop: 4 }}>
                    {hidden ? '••••••' : '−$ 285.500'}
                  </div>
                </div>
              </div>

              <div style={{ borderTop: '1px solid var(--border)', paddingTop: 14, display: 'grid', gap: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>Café y pandebono</div>
                    <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>Efectivo · Hoy</div>
                  </div>
                  <div className="tabular-nums" style={{ fontWeight: 700 }}>
                    {hidden ? '••••' : '−$ 12.500'}
                  </div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>Meta · Viaje a Santa Marta</div>
                    <div style={{ fontSize: 12, color: 'var(--income)' }}>Redondeo automático</div>
                  </div>
                  <div className="tabular-nums" style={{ fontWeight: 700, color: 'var(--income)' }}>
                    {hidden ? '••••' : '+$ 2.500'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Bento Showcase */}
        <section style={{ marginTop: 68 }}>
          <div className="bento-grid">
            <div
              className="card card-interactive bento-span-7 anim-fade-up"
              style={{ ['--delay' as string]: '120ms', display: 'grid', gap: 16 }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--primary)' }}>
                    REPORTES EN TIEMPO REAL
                  </div>
                  <h2 className="font-display" style={{ margin: '4px 0 0', fontSize: 24 }}>
                    Tus gráficas, sin configuraciones
                  </h2>
                </div>
                <span className="pill" style={{ background: 'var(--surface-2)', color: 'var(--ink-muted)' }}>
                  Día · Semana · Mes
                </span>
              </div>

              <div
                style={{
                  height: 150,
                  display: 'flex',
                  alignItems: 'flex-end',
                  justifyContent: 'space-between',
                  gap: 12,
                  padding: '16px 12px 6px',
                  background: 'var(--surface-2)',
                  borderRadius: 16,
                }}
              >
                {MINI_BARS.map((bar, idx) => (
                  <div
                    key={bar.label}
                    style={{
                      flex: 1,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 8,
                      height: '100%',
                      justifyContent: 'flex-end',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: '100%' }}>
                      {bar.inc > 0 ? (
                        <div
                          className="anim-bar"
                          style={{
                            ['--delay' as string]: `${160 + idx * 65}ms`,
                            width: 10,
                            height: `${bar.inc}%`,
                            borderRadius: 6,
                            background: 'var(--income)',
                          }}
                        />
                      ) : null}
                      <div
                        className="anim-bar"
                        style={{
                          ['--delay' as string]: `${200 + idx * 65}ms`,
                          width: 10,
                          height: `${bar.exp}%`,
                          borderRadius: 6,
                          background: 'var(--primary)',
                        }}
                      />
                    </div>
                    <span style={{ fontSize: 11, color: 'var(--ink-muted)', fontWeight: 600 }}>
                      {bar.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div
              className="card card-interactive bento-span-5 anim-fade-up"
              style={{ ['--delay' as string]: '220ms', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 16 }}
            >
              <div>
                <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--income)' }}>
                  METAS CON PLAN DE AHORRO
                </div>
                <h2 className="font-display" style={{ margin: '4px 0 0', fontSize: 24 }}>
                  Ahorra con redondeo automático
                </h2>
                <p style={{ margin: '8px 0 0', color: 'var(--ink-muted)', fontSize: 14, lineHeight: 1.55 }}>
                  Cada gasto sube al siguiente múltiplo y envía la diferencia directo a tu meta, sin
                  pasarte del saldo del bolsillo.
                </p>
              </div>

              <div style={{ background: 'var(--surface-2)', borderRadius: 16, padding: 16, display: 'grid', gap: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600, fontSize: 14 }}>
                  <span>Viaje a Santa Marta</span>
                  <span className="tabular-nums" style={{ color: 'var(--income)' }}>
                    65%
                  </span>
                </div>
                <div style={{ height: 10, borderRadius: 999, background: 'var(--border)', overflow: 'hidden' }}>
                  <div
                    className="anim-progress"
                    style={{
                      ['--delay' as string]: '320ms',
                      width: '65%',
                      height: '100%',
                      borderRadius: 999,
                      background: 'var(--income)',
                    }}
                  />
                </div>
                <div className="tabular-nums" style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                  {hidden ? '•••••• de ••••••' : '$ 780.000 de $ 1.200.000'}
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
