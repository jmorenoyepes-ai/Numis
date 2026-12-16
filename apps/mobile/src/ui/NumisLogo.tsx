import React from 'react';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';

export interface NumisLogoProps {
  size?: number;
}

/**
 * Orbit Monogram: architectural matte Terracota coin with an asymmetric orbital rim
 * and a continuous geometric "N" monogram (no plastic 3D sheen).
 */
export function NumisLogo({ size = 56 }: NumisLogoProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" accessibilityLabel="Logo de Numis">
      <Defs>
        <LinearGradient id="numisClay" x1="12%" y1="8%" x2="88%" y2="92%">
          <Stop offset="0%" stopColor="#CC673D" />
          <Stop offset="100%" stopColor="#9A4322" />
        </LinearGradient>
      </Defs>

      {/* Subtle outer orbital arc (coin edge motif) */}
      <Path
        d="M 86 30 A 44 44 0 1 1 68 12"
        fill="none"
        stroke="#E07A4F"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeOpacity={0.65}
      />

      {/* Matte Terracota coin disc */}
      <Circle cx="50" cy="50" r="39" fill="url(#numisClay)" />

      {/* Fine inner hairline */}
      <Circle
        cx="50"
        cy="50"
        r="33.5"
        fill="none"
        stroke="#FFFDF9"
        strokeOpacity={0.22}
        strokeWidth="1.2"
      />

      {/* Continuous architectural N monogram */}
      <Path
        d="M 35 66 V 34 L 65 66 V 34"
        fill="none"
        stroke="#FFFDF9"
        strokeWidth="6.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
