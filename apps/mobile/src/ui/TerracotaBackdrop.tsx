import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';

import { useTheme } from '@/theme';

/**
 * Clean, restrained monochromatic studio backdrop.
 * Keeps focus on typography, Terracota accents, and Glass surfaces.
 */
export function TerracotaBackdrop() {
  const { colors, isDark } = useTheme();

  return (
    <View pointerEvents="none" style={[styles.container, { backgroundColor: colors.bg }]}>
      <Svg width="100%" height="100%" viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice">
        <Defs>
          <LinearGradient id="studioBase" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor={isDark ? '#1E1713' : '#FCF8F3'} />
            <Stop offset="100%" stopColor={isDark ? '#140F0C' : '#F3EAE0'} />
          </LinearGradient>

          <RadialGradient id="topKeyLight" cx="50%" cy="0%" r="68%">
            <Stop
              offset="0%"
              stopColor={isDark ? '#34241C' : '#FFFFFF'}
              stopOpacity={isDark ? 0.55 : 0.75}
            />
            <Stop offset="100%" stopColor={colors.bg} stopOpacity={0} />
          </RadialGradient>
        </Defs>

        <Rect x="0" y="0" width="390" height="844" fill="url(#studioBase)" />
        <Rect x="0" y="0" width="390" height="844" fill="url(#topKeyLight)" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
});
