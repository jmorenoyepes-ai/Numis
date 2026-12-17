import React from 'react';

export interface NumisLogoProps {
  size?: number;
}

/**
 * Refined architectural Numis monogram inside a warm espresso squircle
 * with subtle terracotta coin-ribbon depth (matching mobile NumisLogo).
 */
export function NumisLogo({ size = 36 }: NumisLogoProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-label="Logo de Numis">
      <defs>
        <linearGradient id="numisSquircleWeb" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#35241A" />
          <stop offset="100%" stopColor="#1B120C" />
        </linearGradient>
        <linearGradient id="numisRibbonWeb" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F09369" />
          <stop offset="55%" stopColor="#E07A4F" />
          <stop offset="100%" stopColor="#B5562F" />
        </linearGradient>
        <linearGradient id="numisIvoryWeb" x1="0%" y1="0%" x2="0%" y2="100%">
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
        fill="url(#numisSquircleWeb)"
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

      <rect x="27" y="27" width="13" height="46" rx="6.5" fill="url(#numisIvoryWeb)" />
      <rect x="60" y="27" width="13" height="46" rx="6.5" fill="url(#numisIvoryWeb)" />

      <path
        d="M 30 29 C 34 26 39 27 42 32 L 70 67 C 73 71 71 74 66 74 C 62 74 59 72 57 69 L 29 34 C 27 31 28 30 30 29 Z"
        fill="url(#numisRibbonWeb)"
      />
    </svg>
  );
}
