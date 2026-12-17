'use client';

import React, { useEffect, useSyncExternalStore } from 'react';

export function NumisLogoMark({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-label="Logo de Numis">
      <defs>
        <linearGradient id="webSquircle" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#35241A" />
          <stop offset="100%" stopColor="#1B120C" />
        </linearGradient>
        <linearGradient id="webRibbon" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F09369" />
          <stop offset="55%" stopColor="#E07A4F" />
          <stop offset="100%" stopColor="#B5562F" />
        </linearGradient>
        <linearGradient id="webIvory" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFDF9" />
          <stop offset="100%" stopColor="#EFE3D3" />
        </linearGradient>
      </defs>
      <rect
        x="4"
        y="4"
        width="92"
        height="92"
        rx="26"
        fill="url(#webSquircle)"
        stroke="#4D3628"
        strokeWidth="1.5"
      />
      <circle
        cx="50"
        cy="50"
        r="34"
        fill="none"
        stroke="#E07A4F"
        strokeOpacity="0.18"
        strokeWidth="1.5"
      />
      <rect x="27" y="27" width="13" height="46" rx="6.5" fill="url(#webIvory)" />
      <rect x="60" y="27" width="13" height="46" rx="6.5" fill="url(#webIvory)" />
      <path
        d="M 30 29 C 34 26 39 27 42 32 L 70 67 C 73 71 71 74 66 74 C 62 74 59 72 57 69 L 29 34 C 27 31 28 30 30 29 Z"
        fill="url(#webRibbon)"
      />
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
      className="n-btn n-btn-secondary"
      aria-label={dark ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
      style={{ padding: '10px 14px' }}
    >
      <span aria-hidden="true">{dark ? '☀' : '☾'}</span>
      <span>{dark ? 'Claro' : 'Oscuro'}</span>
    </button>
  );
}

export function EyeIcon({ hidden, size = 18 }: { hidden: boolean; size?: number }) {
  return hidden ? (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
      <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  ) : (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

export function PocketIcon({ size = 17 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1" />
      <path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4" />
    </svg>
  );
}
