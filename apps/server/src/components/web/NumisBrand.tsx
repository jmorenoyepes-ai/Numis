'use client';

import React, { useEffect, useSyncExternalStore } from 'react';

/**
 * Sculptural Numis brand mark: two interlocking Terracota coin-arcs forming
 * an abstract, fluid "N" fold without any boxy container.
 */
export function NumisLogoMark({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-label="Logo de Numis">
      <defs>
        <linearGradient id="numisArcWarm" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#E07A4F" />
          <stop offset="100%" stopColor="#B5562F" />
        </linearGradient>
        <linearGradient id="numisArcDeep" x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#8E3E1E" />
          <stop offset="100%" stopColor="#C9663D" />
        </linearGradient>
      </defs>
      {/* Left ascending pillar & coin curve */}
      <path
        d="M22 76V34C22 25.2 29.2 18 38 18C43.4 18 48.2 20.7 51.1 25.2L66 48V24C66 20.7 68.7 18 72 18C75.3 18 78 20.7 78 24V66C78 74.8 70.8 82 62 82C56.6 82 51.8 79.3 48.9 74.8L34 52V76C34 79.3 31.3 82 28 82C24.7 82 22 79.3 22 76Z"
        fill="url(#numisArcDeep)"
      />
      {/* Overlapping luminous terracotta fold */}
      <path
        d="M34 34C34 25.2 41.2 18 50 18C55.4 18 60.2 20.7 63.1 25.2L78 48V66C78 74.8 70.8 82 62 82C56.6 82 51.8 79.3 48.9 74.8L34 52V34Z"
        fill="url(#numisArcWarm)"
        fillOpacity="0.88"
      />
      {/* Subtle coin accent dot */}
      <circle cx="28" cy="24" r="4.5" fill="#FBF5EE" fillOpacity="0.85" />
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
