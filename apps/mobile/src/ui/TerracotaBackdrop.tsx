import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';

import { useTheme } from '@/theme';

/**
 * Warm Terracota studio backdrop with subtle organic clay and olive ambient glows.
 * Gives GlassSurface cards real depth in both light and dark modes without visual noise.
 */
export function TerracotaBackdrop() {
  const { colors, isDark } = useTheme();

  return (
    <View pointerEvents="none" style={[styles.container, { backgroundColor: colors.bg }]}>
      <Svg width="100%" height="100%" viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice">
        <Defs>
          <LinearGradient id="studioBase" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor={isDark ? '#1D1511' : '#F4EDE3'} />
            <Stop offset="100%" stopColor={isDark ? '#130E0B' : '#EAE0D4'} />
          </LinearGradient>

          <RadialGradient id="topKeyLight" cx="50%" cy="0%" r="65%">
            <Stop
              offset="0%"
              stopColor={isDark ? '#38251B' : '#FAF5EE'}
              stopOpacity={isDark ? 0.55 : 0.45}
            />
            <Stop offset="100%" stopColor={colors.bg} stopOpacity={0} />
          </RadialGradient>

          <RadialGradient id="clayGlow" cx="15%" cy="18%" r="48%">
            <Stop
              offset="0%"
              stopColor={isDark ? '#8C3F20' : '#DFAC92'}
              stopOpacity={isDark ? 0.24 : 0.24}
            />
            <Stop offset="100%" stopColor={colors.bg} stopOpacity={0} />
          </RadialGradient>

          <RadialGradient id="oliveGlow" cx="88%" cy="54%" r="46%">
            <Stop
              offset="0%"
              stopColor={isDark ? '#4B572D' : '#C5CFAA'}
              stopOpacity={isDark ? 0.2 : 0.22}
            />
            <Stop offset="100%" stopColor={colors.bg} stopOpacity={0} />
          </RadialGradient>
        </Defs>

        <Rect x="0" y="0" width="390" height="844" fill="url(#studioBase)" />
        <Rect x="0" y="0" width="390" height="844" fill="url(#topKeyLight)" />
        <Rect x="0" y="0" width="390" height="844" fill="url(#clayGlow)" />
        <Rect x="0" y="0" width="390" height="844" fill="url(#oliveGlow)" />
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
