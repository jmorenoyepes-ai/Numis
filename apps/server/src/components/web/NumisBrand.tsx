'use client';

import React, { useEffect, useSyncExternalStore } from 'react';

/**
 * 3D isometric animated Numis coin/prism emblem:
 * - Faceted 3D hexagonal coin (top, left, right Terracota planes + specular rim)
 *   representing the 3 Numis pillars: balance, pockets, and goals.
 * - Embossed 3D "N" monogram with an ascending Oliva ribbon symbolizing growth.
 */
export function NumisLogoMark({ size = 36 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 256 256"
      role="img"
      aria-label="Logo de Numis"
      className="numis-logo-svg"
    >
      <defs>
        <linearGradient id="numisTopFace" x1="48" y1="24" x2="208" y2="128" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F2A37E" />
          <stop offset="100%" stopColor="#E07A4F" />
        </linearGradient>
        <linearGradient id="numisLeftFace" x1="34" y1="74" x2="128" y2="232" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#C96238" />
          <stop offset="100%" stopColor="#9A4626" />
        </linearGradient>
        <linearGradient id="numisRightFace" x1="128" y1="128" x2="222" y2="224" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#9A4626" />
          <stop offset="100%" stopColor="#5C2612" />
        </linearGradient>
        <linearGradient id="numisRibbon" x1="88" y1="76" x2="170" y2="178" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#B8C97F" />
          <stop offset="55%" stopColor="#7C904E" />
          <stop offset="100%" stopColor="#5B6B3A" />
        </linearGradient>
        <linearGradient id="numisPillar" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFDF9" />
          <stop offset="100%" stopColor="#EFE3D5" />
        </linearGradient>
      </defs>

      {/* Soft grounded 3D shadow */}
      <ellipse
        className="numis-shadow-3d"
        cx="128"
        cy="236"
        rx="68"
        ry="10"
        fill="#2B1D14"
        fillOpacity="0.16"
      />

      {/* 3D Isometric Hexagonal Coin / Prism Shell */}
      <g className="numis-prism-3d">
        {/* Top illuminated facet */}
        <polygon
          className="numis-face-top"
          points="128,22 216,72 128,122 40,72"
          fill="url(#numisTopFace)"
        />
        {/* Left mid-tone Terracota facet */}
        <polygon
          className="numis-face-left"
          points="40,72 128,122 128,224 40,174"
          fill="url(#numisLeftFace)"
        />
        {/* Right deep shadow facet */}
        <polygon
          className="numis-face-right"
          points="216,72 216,174 128,224 128,122"
          fill="url(#numisRightFace)"
        />

        {/* Crisp 3D edge bevels */}
        <path
          fill="none"
          stroke="#FFFDF9"
          strokeOpacity="0.38"
          strokeWidth="2.5"
          strokeLinejoin="round"
          d="M40 72 L128 22 L216 72 M40 72 L128 122 L216 72 M128 122 L128 224"
        />

        {/* Inner recessed 3D face frame */}
        <polygon
          points="128,42 196,81 196,165 128,204 60,165 60,81"
          fill="#2B1D14"
          fillOpacity="0.18"
          stroke="#FFFDF9"
          strokeOpacity="0.16"
          strokeWidth="1.5"
        />

        {/* Embossed 3D "N" Monogram: Left Pillar + Ascending Oliva Ribbon + Right Pillar */}
        <g className="numis-n-left">
          <rect x="82" y="82" width="22" height="92" rx="11" fill="url(#numisPillar)" />
        </g>
        <g className="numis-n-right">
          <rect x="152" y="82" width="22" height="92" rx="11" fill="url(#numisPillar)" />
        </g>
        <path
          className="numis-n-diag"
          d="M93 93 L163 163"
          fill="none"
          stroke="url(#numisRibbon)"
          strokeWidth="22"
          strokeLinecap="round"
        />
        {/* Specular highlight along the 3D N ribbon */}
        <path
          className="numis-n-diag"
          d="M95 89 L161 155"
          fill="none"
          stroke="#FFFDF9"
          strokeOpacity="0.35"
          strokeWidth="3"
          strokeLinecap="round"
        />
        {/* Peak growth node */}
        <circle className="numis-trend-dot" cx="163" cy="93" r="6" fill="#A3B56B" />
      </g>
    </svg>
  );
}

const THEME_EVENT = 'numis-theme-change';

function getThemeSnapshot(): boolean {
  if (typeof window === 'undefined') return false;
  const saved = window.localStorage.getItem('numis-web-theme');
  if (saved === 'dark') return true;
  if (saved === 'light') return false;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
}

function subscribeTheme(callback: () => void): () => void {
  window.addEventListener(THEME_EVENT, callback);
  window.addEventListener('storage', callback);
  return () => {
    window.removeEventListener(THEME_EVENT, callback);
    window.removeEventListener('storage', callback);
  };
}

/** Icon-only theme toggle button (sun / moon). */
export function ThemeToggle() {
  const dark = useSyncExternalStore(subscribeTheme, getThemeSnapshot, () => false);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
  }, [dark]);

  const toggle = () => {
    const next = !dark;
    window.localStorage.setItem('numis-web-theme', next ? 'dark' : 'light');
    window.dispatchEvent(new Event(THEME_EVENT));
  };

  return (
    <button
      type="button"
      onClick={toggle}
      className="btn btn-secondary"
      aria-label={dark ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
      title={dark ? 'Tema claro' : 'Tema oscuro'}
      style={{ width: 40, height: 40, padding: 0, borderRadius: 12 }}
    >
      {dark ? (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
        </svg>
      ) : (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
        </svg>
      )}
    </button>
  );
}
