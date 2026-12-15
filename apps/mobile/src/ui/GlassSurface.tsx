import { GlassView, isGlassEffectAPIAvailable } from 'expo-glass-effect';
import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme';

export interface GlassSurfaceProps extends ViewProps {
  children: React.ReactNode;
  tintColor?: string;
  interactive?: boolean;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
}

const canUseNativeGlass = isGlassEffectAPIAvailable();

/**
 * Renders native iOS Liquid Glass when available, falling back to
 * translucent Terracota surface + highlight border on Android and older iOS.
 */
export function GlassSurface({
  children,
  tintColor,
  interactive = false,
  borderRadius = 20,
  style,
  ...rest
}: GlassSurfaceProps) {
  const { colors, isDark } = useTheme();

  if (canUseNativeGlass) {
    return (
      <GlassView
        glassEffectStyle="regular"
        tintColor={tintColor ?? colors.glassSurface}
        isInteractive={interactive}
        colorScheme={isDark ? 'dark' : 'light'}
        style={[
          styles.base,
          {
            borderRadius,
            borderColor: colors.glassBorder,
          },
          style,
        ]}
        {...rest}
      >
        {children}
      </GlassView>
    );
  }

  return (
    <View
      style={[
        styles.base,
        {
          borderRadius,
          backgroundColor: tintColor ?? colors.glassSurface,
          borderColor: colors.glassBorder,
        },
        style,
      ]}
      {...rest}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    borderWidth: 1,
    overflow: 'hidden',
  },
});
