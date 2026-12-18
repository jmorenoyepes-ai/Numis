import React from 'react';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';

export interface NumisLogoProps {
  size?: number;
}

/**
 * Sculptural Numis brand mark: two interlocking Terracota coin-arcs forming
 * an abstract, fluid "N" fold without any boxy container.
 */
export function NumisLogo({ size = 56 }: NumisLogoProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" accessibilityLabel="Logo de Numis">
      <Defs>
        <LinearGradient id="numisArcWarm" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#E07A4F" />
          <Stop offset="100%" stopColor="#B5562F" />
        </LinearGradient>
        <LinearGradient id="numisArcDeep" x1="0%" y1="100%" x2="100%" y2="0%">
          <Stop offset="0%" stopColor="#8E3E1E" />
          <Stop offset="100%" stopColor="#C9663D" />
        </LinearGradient>
      </Defs>
      <Path
        d="M22 76V34C22 25.2 29.2 18 38 18C43.4 18 48.2 20.7 51.1 25.2L66 48V24C66 20.7 68.7 18 72 18C75.3 18 78 20.7 78 24V66C78 74.8 70.8 82 62 82C56.6 82 51.8 79.3 48.9 74.8L34 52V76C34 79.3 31.3 82 28 82C24.7 82 22 79.3 22 76Z"
        fill="url(#numisArcDeep)"
      />
      <Path
        d="M34 34C34 25.2 41.2 18 50 18C55.4 18 60.2 20.7 63.1 25.2L78 48V66C78 74.8 70.8 82 62 82C56.6 82 51.8 79.3 48.9 74.8L34 52V34Z"
        fill="url(#numisArcWarm)"
        fillOpacity="0.88"
      />
      <Circle cx="28" cy="24" r="4.5" fill="#FBF5EE" fillOpacity="0.85" />
    </Svg>
  );
}
