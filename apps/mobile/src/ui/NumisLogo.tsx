import React from 'react';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

export interface NumisLogoProps {
  size?: number;
}

/**
 * Architectural folded-ribbon "N" emblem inside a warm espresso squircle.
 * Clean geometric facets inspired by paper ledgers (no generic circle-with-letter).
 */
export function NumisLogo({ size = 56 }: NumisLogoProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" accessibilityLabel="Logo de Numis">
      <Defs>
        <LinearGradient id="numisSquircle" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#35241A" />
          <Stop offset="100%" stopColor="#1E140E" />
        </LinearGradient>
        <LinearGradient id="numisRibbon" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#E68356" />
          <Stop offset="100%" stopColor="#B5562F" />
        </LinearGradient>
      </Defs>

      {/* Espresso rounded squircle base */}
      <Rect
        x="4"
        y="4"
        width="92"
        height="92"
        rx="26"
        fill="url(#numisSquircle)"
        stroke="#4D3628"
        strokeWidth="1.5"
      />

      {/* Left vertical ledger pillar */}
      <Path d="M 28 72 V 28 L 41 28 V 72 Z" fill="#FFFDF9" />

      {/* Right vertical ledger pillar */}
      <Path d="M 59 72 V 28 L 72 28 V 72 Z" fill="#FFFDF9" />

      {/* Folded terracotta diagonal ribbon connecting both pillars */}
      <Path d="M 28 28 L 41 28 L 72 72 L 59 72 Z" fill="url(#numisRibbon)" />
    </Svg>
  );
}
