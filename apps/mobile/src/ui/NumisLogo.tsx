import React from 'react';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Polygon, Rect, Stop } from 'react-native-svg';

export interface NumisLogoProps {
  size?: number;
}

/**
 * 3D isometric Numis coin/prism emblem:
 * faceted Terracota hexagonal coin + embossed 3D "N" monogram with Oliva ribbon.
 */
export function NumisLogo({ size = 56 }: NumisLogoProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 256 256" accessibilityLabel="Logo de Numis">
      <Defs>
        <LinearGradient id="numisTopFace" x1="48" y1="24" x2="208" y2="128" gradientUnits="userSpaceOnUse">
          <Stop offset="0%" stopColor="#F2A37E" />
          <Stop offset="100%" stopColor="#E07A4F" />
        </LinearGradient>
        <LinearGradient id="numisLeftFace" x1="34" y1="74" x2="128" y2="232" gradientUnits="userSpaceOnUse">
          <Stop offset="0%" stopColor="#C96238" />
          <Stop offset="100%" stopColor="#9A4626" />
        </LinearGradient>
        <LinearGradient id="numisRightFace" x1="128" y1="128" x2="222" y2="224" gradientUnits="userSpaceOnUse">
          <Stop offset="0%" stopColor="#9A4626" />
          <Stop offset="100%" stopColor="#5C2612" />
        </LinearGradient>
        <LinearGradient id="numisRibbon" x1="88" y1="76" x2="170" y2="178" gradientUnits="userSpaceOnUse">
          <Stop offset="0%" stopColor="#B8C97F" />
          <Stop offset="55%" stopColor="#7C904E" />
          <Stop offset="100%" stopColor="#5B6B3A" />
        </LinearGradient>
        <LinearGradient id="numisPillar" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor="#FFFDF9" />
          <Stop offset="100%" stopColor="#EFE3D5" />
        </LinearGradient>
      </Defs>

      <Ellipse cx="128" cy="236" rx="68" ry="10" fill="#2B1D14" fillOpacity="0.16" />

      <G>
        <Polygon points="128,22 216,72 128,122 40,72" fill="url(#numisTopFace)" />
        <Polygon points="40,72 128,122 128,224 40,174" fill="url(#numisLeftFace)" />
        <Polygon points="216,72 216,174 128,224 128,122" fill="url(#numisRightFace)" />

        <Path
          fill="none"
          stroke="#FFFDF9"
          strokeOpacity="0.38"
          strokeWidth="2.5"
          strokeLinejoin="round"
          d="M40 72 L128 22 L216 72 M40 72 L128 122 L216 72 M128 122 L128 224"
        />

        <Polygon
          points="128,42 196,81 196,165 128,204 60,165 60,81"
          fill="#2B1D14"
          fillOpacity="0.18"
          stroke="#FFFDF9"
          strokeOpacity="0.16"
          strokeWidth="1.5"
        />

        <Rect x="82" y="82" width="22" height="92" rx="11" fill="url(#numisPillar)" />
        <Rect x="152" y="82" width="22" height="92" rx="11" fill="url(#numisPillar)" />
        <Path
          d="M93 93 L163 163"
          fill="none"
          stroke="url(#numisRibbon)"
          strokeWidth="22"
          strokeLinecap="round"
        />
        <Path
          d="M95 89 L161 155"
          fill="none"
          stroke="#FFFDF9"
          strokeOpacity="0.35"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <Circle cx="163" cy="93" r="6" fill="#A3B56B" />
      </G>
    </Svg>
  );
}
