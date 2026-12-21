'use client';

import React from 'react';

import { Tilt3DCard } from '@/components/web/Tilt3DCard';
import { WEEK_SNAPSHOTS } from './landingData';

/** Tarjetas de la izquierda de la portada: gráfica semanal de muestra y registro por voz. */
export function LandingShowcaseLeft({ chartTick }: { chartTick: number }) {
  const weekSnapshot = WEEK_SNAPSHOTS[chartTick % WEEK_SNAPSHOTS.length] ?? WEEK_SNAPSHOTS[0];
  return (
    <div className="triptych-side intro-stagger" style={{ ['--delay' as string]: '340ms' }}>
      <Tilt3DCard style={{ padding: 20, boxShadow: 'var(--shadow-card)' }}>
        <div style={{ display: 'grid', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--primary)' }}>
              GRÁFICA SEMANAL
            </span>
            <span style={{ fontSize: 11, color: 'var(--ink-muted)' }}>{weekSnapshot.label}</span>
          </div>
          <span className="chart-legend" style={{ fontSize: 11 }}>
            <span>
              <i style={{ background: 'var(--income)' }} />
              Ingresos
            </span>
            <span>
              <i style={{ background: 'var(--primary)' }} />
              Gastos
            </span>
          </span>
          <div
            role="img"
            aria-label={`Ingresos y gastos por día, ${weekSnapshot.label.toLowerCase()}`}
            style={{
              height: 110,
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
              gap: 8,
              padding: '10px 8px 4px',
              background: 'var(--surface-2)',
              borderRadius: 14,
            }}
          >
            {weekSnapshot.bars.map((b, idx) => (
              <div
                key={`${b.day}-${idx}`}
                style={{
                  flex: 1,
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'flex-end',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: 3, height: '100%' }}>
                  <div
                    className="anim-bar"
                    style={{
                      ['--delay' as string]: `${220 + idx * 60}ms`,
                      width: 7,
                      height: `${b.inc}%`,
                      opacity: b.inc > 0 ? 1 : 0,
                      borderRadius: 4,
                      background: 'var(--income)',
                      transition: 'height 500ms cubic-bezier(0.22, 1, 0.36, 1), opacity 300ms ease',
                    }}
                  />
                  <div
                    className="anim-bar"
                    style={{
                      ['--delay' as string]: `${260 + idx * 60}ms`,
                      width: 7,
                      height: `${b.exp}%`,
                      borderRadius: 4,
                      background: 'var(--primary)',
                      transition: 'height 500ms cubic-bezier(0.22, 1, 0.36, 1)',
                    }}
                  />
                </div>
                <span style={{ fontSize: 10, color: 'var(--ink-muted)', fontWeight: 600 }}>
                  {b.day}
                </span>
              </div>
            ))}
          </div>
        </div>
      </Tilt3DCard>

      <Tilt3DCard
        style={{
          padding: 20,
          background: 'var(--surface-2)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        <div style={{ display: 'grid', gap: 10 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--ink-muted)' }}>
            REGISTRO POR VOZ
          </span>
          <div
            style={{
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: 12,
              padding: '10px 12px',
              fontSize: 14,
              fontWeight: 500,
            }}
          >
            &ldquo;Gasté 12 mil en café&rdquo;
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
            <span style={{ color: 'var(--ink-muted)' }}>Comida</span>
            <span className="tabular-nums" style={{ fontWeight: 600 }}>
              −$ 12.000
            </span>
          </div>
        </div>
      </Tilt3DCard>
    </div>
  );
}
