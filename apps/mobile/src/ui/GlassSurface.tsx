import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from 'expo-glass-effect';
import React, { useEffect, useState } from 'react';
import {
  AccessibilityInfo,
  Platform,
  StyleSheet,
  View,
  type StyleProp,
  type ViewProps,
  type ViewStyle,
} from 'react-native';

import { requireOptionalNativeModule } from 'expo';

import { useTheme } from '@/theme';

/**
 * expo-blur is native: Expo Go has it, but an APK built before it was added doesn't, and
 * importing it there breaks the screen. Load it only if its native module is present;
 * otherwise GlassSurface uses the solid surface (the same as "Reduce transparency").
 */
const BlurView: typeof import('expo-blur').BlurView | null =
  Platform.OS !== 'web' && requireOptionalNativeModule('ExpoBlur') === null
    ? null
    : // eslint-disable-next-line @typescript-eslint/no-require-imports -- loaded only when the native module exists
      (require('expo-blur') as typeof import('expo-blur')).BlurView;

export type GlassIntensityVariant = 'control' | 'sheet';

export interface GlassSurfaceProps extends ViewProps {
  children: React.ReactNode;
  tintColor?: string;
  interactive?: boolean;
  borderRadius?: number;
  intensityVariant?: GlassIntensityVariant;
  style?: StyleProp<ViewStyle>;
}

const canUseLiquidGlass = isLiquidGlassAvailable() && isGlassEffectAPIAvailable();

/**
 * Single gateway to glass across the app (SKILL.md § 2):
 * - iOS 26+: native GlassView (never with opacity < 1 on it or parents; key guards isInteractive)
 * - Older iOS & Android: BlurView (intensity 40 controls, 60 sheets/bar; dimezisBlurViewSdk31Plus on Android)
 * - Reduce Transparency enabled: solid colors.surface with 1px glassBorder
 */
export function GlassSurface({
  children,
  tintColor,
  interactive = false,
  borderRadius = 20,
  intensityVariant = 'control',
  style,
  ...rest
}: GlassSurfaceProps) {
  const { colors, isDark } = useTheme();
  const [reduceTransparency, setReduceTransparency] = useState(false);

  useEffect(() => {
    if (
      Platform.OS === 'web' ||
      typeof AccessibilityInfo.isReduceTransparencyEnabled !== 'function'
    ) {
      return;
    }
    let mounted = true;
    void AccessibilityInfo.isReduceTransparencyEnabled().then((enabled) => {
      if (mounted) setReduceTransparency(enabled);
    });
    const sub = AccessibilityInfo.addEventListener?.('reduceTransparencyChanged', (enabled) => {
      setReduceTransparency(enabled);
    });
    return () => {
      mounted = false;
      sub?.remove?.();
    };
  }, []);

  const borderStyle = {
    borderRadius,
    borderColor: colors.glassBorder,
  };

  if (reduceTransparency || BlurView === null) {
    return (
      <View
        style={[
          styles.base,
          borderStyle,
          { backgroundColor: tintColor ?? colors.surface },
          style,
        ]}
        {...rest}
      >
        {children}
      </View>
    );
  }

  if (canUseLiquidGlass) {
    return (
      <GlassView
        key={interactive ? 'glass-interactive' : 'glass-static'}
        glassEffectStyle="regular"
        tintColor={tintColor ?? colors.glassSurface}
        isInteractive={interactive}
        colorScheme={isDark ? 'dark' : 'light'}
        style={[styles.base, borderStyle, style]}
        {...rest}
      >
        {children}
      </GlassView>
    );
  }

  const intensity = intensityVariant === 'sheet' ? 60 : 40;

  return (
    <BlurView
      intensity={intensity}
      tint={isDark ? 'dark' : 'light'}
      experimentalBlurMethod={Platform.OS === 'android' ? 'dimezisBlurViewSdk31Plus' : 'none'}
      style={[
        styles.base,
        borderStyle,
        { backgroundColor: tintColor ?? colors.glassSurface },
        style,
      ]}
      {...rest}
    >
      {children}
    </BlurView>
  );
}

const styles = StyleSheet.create({
  base: {
    borderWidth: 1,
    overflow: 'hidden',
  },
});
