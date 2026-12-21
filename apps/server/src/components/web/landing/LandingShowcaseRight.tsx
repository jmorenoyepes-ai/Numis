'use client';

import { formatCOP } from '@numis/shared';
import React, { useState } from 'react';

import { Tilt3DCard } from '@/components/web/Tilt3DCard';
import { DONUT_SNAPSHOTS, ROUNDUP_SAMPLES } from './landingData';

/** Tarjetas de la derecha de la portada: dona de categorías y simulador de redondeo. */
export function LandingShowcaseRight({ chartTick }: { chartTick: number }) {
  const [sampleIdx, setSampleIdx] = useState(0);
  const donutSnapshot = DONUT_SNAPSHOTS[chartTick % DONUT_SNAPSHOTS.length] ?? DONUT_SNAPSHOTS[0];
  const donutArcs = donutSnapshot.slices.reduce<{
    items: Array<{ label: string; pct: number; color: string; offset: number }>;
    acc: number;
  }>(
    (state, slice) => {
      const offset = 25 - state.acc;
      state.items.push({ ...slice, offset });
      state.acc += slice.pct;
      return state;
    },
    { items: [], acc: 0 },
  ).items;
  const activeSample = ROUNDUP_SAMPLES[sampleIdx] ?? ROUNDUP_SAMPLES[0];
  const roundupGain = activeSample.rounded - activeSample.spent;
  return (
    <div className="triptych-side intro-stagger" style={{ ['--delay' as string]: '460ms' }}>
      <Tilt3DCard style={{ padding: 20, boxShadow: 'var(--shadow-card)' }}>
        <div style={{ display: 'grid', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--income)' }}>
              POR CATEGORÍA
            </span>
            <span style={{ fontSize: 11, color: 'var(--ink-muted)' }}>{donutSnapshot.label}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            {/* Clean SVG Donut Ring */}
            <svg width="78" height="78" viewBox="0 0 42 42" aria-label="Gráfica por categoría">
              <circle
                cx="21"
                cy="21"
                r="15.9"
                fill="transparent"
                stroke="var(--surface-2)"
                strokeWidth="5.5"
              />
              {donutArcs.map((arc) => (
                <circle
                  key={arc.label}
                  cx="21"
                  cy="21"
                  r="15.9"
                  fill="transparent"
                  stroke={arc.color}
                  strokeWidth="5.5"
                  strokeDasharray={`${arc.pct} ${100 - arc.pct}`}
                  strokeDashoffset={arc.offset}
                  style={{
                    transition:
                      'stroke-dasharray 550ms cubic-bezier(0.22, 1, 0.36, 1), stroke-dashoffset 550ms cubic-bezier(0.22, 1, 0.36, 1)',
                  }}
                />
              ))}
            </svg>

            <div style={{ display: 'grid', gap: 5, flex: 1, fontSize: 12 }}>
              {donutSnapshot.slices.map((s) => (
                <div
                  key={s.label}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <span
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      color: 'var(--ink-muted)',
                    }}
                  >
                    <span style={{ width: 8, height: 8, borderRadius: 4, background: s.color }} />
                    {s.label}
                  </span>
                  <span className="tabular-nums" style={{ fontWeight: 600 }}>
                    {s.pct}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Tilt3DCard>

      <Tilt3DCard style={{ padding: 20, boxShadow: 'var(--shadow-card)' }}>
        <div style={{ display: 'grid', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--income)' }}>
              REDONDEO A METAS
            </span>
            <span
              className="tabular-nums"
              style={{ fontSize: 12, fontWeight: 600, color: 'var(--income)' }}
            >
              +{formatCOP(roundupGain)}
            </span>
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {ROUNDUP_SAMPLES.map((s, idx) => (
              <button
                key={s.label}
                type="button"
                onClick={() => setSampleIdx(idx)}
                className={idx === sampleIdx ? 'btn btn-primary' : 'btn btn-secondary'}
                style={{ padding: '4px 9px', fontSize: 11 }}
              >
                {s.label}
              </button>
            ))}
          </div>
          <div
            style={{
              height: 8,
              borderRadius: 999,
              background: 'var(--surface-2)',
              overflow: 'hidden',
            }}
          >
            <div
              className="anim-progress"
              style={{
                width: `${Math.min(100, Math.round(((780_000 + roundupGain) / 1_200_000) * 100))}%`,
                height: '100%',
                borderRadius: 999,
                background: 'var(--income)',
              }}
            />
          </div>
        </div>
      </Tilt3DCard>
    </div>
  );
}
