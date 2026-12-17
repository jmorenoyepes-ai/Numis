import React from 'react';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

export interface NumisLogoProps {
  size?: number;
}

/**
 * Refined architectural Numis monogram inside a warm espresso squircle
 * with subtle terracotta coin-ribbon depth.
 */
export function NumisLogo({ size = 56 }: NumisLogoProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" accessibilityLabel="Logo de Numis">
      <Defs>
        <LinearGradient id="numisSquircle" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#35241A" />
          <Stop offset="100%" stopColor="#1B120C" />
        </LinearGradient>
        <LinearGradient id="numisRibbon" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#F09369" />
          <Stop offset="55%" stopColor="#E07A4F" />
          <Stop offset="100%" stopColor="#B5562F" />
        </LinearGradient>
        <LinearGradient id="numisIvory" x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0%" stopColor="#FFFDF9" />
          <Stop offset="100%" stopColor="#EFE3D3" />
        </LinearGradient>
      </Defs>

      {/* Espresso rounded squircle */}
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

      {/* Subtle inner coin ring */}
      <Circle
        cx="50"
        cy="50"
        r="34"
        fill="none"
        stroke="#E07A4F"
        strokeOpacity="0.18"
        strokeWidth="1.5"
      />

      {/* Left rounded pillar */}
      <Rect x="27" y="27" width="13" height="46" rx="6.5" fill="url(#numisIvory)" />

      {/* Right rounded pillar */}
      <Rect x="60" y="27" width="13" height="46" rx="6.5" fill="url(#numisIvory)" />

      {/* Diagonal terracotta ribbon */}
      <Path
        d="M 30 29 C 34 26 39 27 42 32 L 70 67 C 73 71 71 74 66 74 C 62 74 59 72 57 69 L 29 34 C 27 31 28 30 30 29 Z"
        fill="url(#numisRibbon)"
      />
    </Svg>
  );
}
