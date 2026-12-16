import React from 'react';
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, Stop } from 'react-native-svg';

export interface NumisLogoProps {
  size?: number;
}

/**
 * Pure vector Numis coin logo with transparent background (no square backdrop).
 */
export function NumisLogo({ size = 56 }: NumisLogoProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" accessibilityLabel="Logo de Numis">
      <Defs>
        <LinearGradient id="coinFace" x1="15%" y1="10%" x2="85%" y2="90%">
          <Stop offset="0%" stopColor="#D46C40" />
          <Stop offset="55%" stopColor="#B5562F" />
          <Stop offset="100%" stopColor="#84381B" />
        </LinearGradient>
        <LinearGradient id="coinGloss" x1="50%" y1="0%" x2="50%" y2="100%">
          <Stop offset="0%" stopColor="#FFFFFF" stopOpacity={0.34} />
          <Stop offset="100%" stopColor="#FFFFFF" stopOpacity={0} />
        </LinearGradient>
      </Defs>

      {/* 3D Coin Edge */}
      <Circle cx="53" cy="52" r="43" fill="#783117" />

      {/* Coin Face */}
      <Circle
        cx="48"
        cy="48"
        r="43"
        fill="url(#coinFace)"
        stroke="#E4845B"
        strokeWidth="2.5"
      />

      {/* Inner Engraved Ring */}
      <Circle
        cx="48"
        cy="48"
        r="34"
        fill="none"
        stroke="#FFFDF9"
        strokeOpacity={0.28}
        strokeWidth="1.5"
      />

      {/* Top Specular Sheen */}
      <Ellipse cx="48" cy="29" rx="28" ry="13" fill="url(#coinGloss)" />

      {/* Crisp Geometric N Monogram */}
      <Path
        d="M34 65V31H42.5L54.5 52.5V31H62V65H53.5L41.5 43.5V65H34Z"
        fill="#FFFDF9"
      />
    </Svg>
  );
}
