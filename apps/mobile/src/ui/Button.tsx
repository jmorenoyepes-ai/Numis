import * as Haptics from 'expo-haptics';
import React from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from '@/theme';
import { GlassSurface } from './GlassSurface';
import { Text } from './Text';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'destructive';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  loading?: boolean;
  haptic?: boolean;
  icon?: React.ReactNode;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
}

const PRESS_DURATION_MS = 120;

const SIZE_MAP: Record<ButtonSize, { minHeight: number; paddingHorizontal: number; hitSlop: number }> = {
  sm: { minHeight: 36, paddingHorizontal: 14, hitSlop: 4 },
  md: { minHeight: 48, paddingHorizontal: 24, hitSlop: 0 },
  lg: { minHeight: 56, paddingHorizontal: 24, hitSlop: 0 },
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  haptic = true,
  icon,
  accessibilityLabel,
  accessibilityHint,
  style,
}: ButtonProps) {
  const { colors, radii } = useTheme();
  const reducedMotion = useReducedMotion();
  const scale = useSharedValue(1);
  const isBlocked = disabled || loading;
  const metrics = SIZE_MAP[size];

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    if (isBlocked || reducedMotion) return;
    scale.set(
      withTiming(0.97, {
        duration: PRESS_DURATION_MS,
        easing: Easing.out(Easing.quad),
      }),
    );
  };

  const handlePressOut = () => {
    if (reducedMotion) return;
    scale.set(
      withTiming(1, {
        duration: PRESS_DURATION_MS,
        easing: Easing.out(Easing.quad),
      }),
    );
  };

  const handlePress = () => {
    if (isBlocked) return;
    if (haptic && Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    onPress();
  };

  const textColor =
    isBlocked && !loading
      ? 'inkMuted'
      : variant === 'primary' || variant === 'destructive'
        ? 'onPrimary'
        : variant === 'ghost'
          ? 'primary'
          : 'ink';

  const spinnerColor =
    variant === 'primary' || variant === 'destructive' ? colors.onPrimary : colors.primary;

  const renderContent = () => (
    <View style={[styles.contentRow, { opacity: isBlocked && !loading && variant !== 'primary' && variant !== 'destructive' ? 0.65 : 1 }]}>
      {loading ? (
        <ActivityIndicator size="small" color={spinnerColor} />
      ) : (
        <>
          {icon}
          <Text variant="label" color={textColor} style={styles.label}>
            {label}
          </Text>
        </>
      )}
    </View>
  );

  return (
    <Pressable
      onPress={handlePress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={isBlocked}
      hitSlop={metrics.hitSlop}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: isBlocked, busy: loading }}
      style={size === 'lg' ? styles.fullWidth : undefined}
    >
      {({ pressed }) => {
        const activePressed = pressed && !isBlocked;

        if (variant === 'ghost') {
          return (
            <Animated.View
              style={[
                styles.base,
                {
                  minHeight: metrics.minHeight,
                  paddingHorizontal: metrics.paddingHorizontal,
                  borderRadius: radii.chip,
                  backgroundColor: activePressed ? colors.surface2 : 'transparent',
                },
                animatedStyle,
                style,
              ]}
            >
              {renderContent()}
            </Animated.View>
          );
        }

        const tintColor =
          variant === 'primary'
            ? activePressed
              ? colors.primaryPressed
              : colors.primary
            : variant === 'destructive'
              ? colors.danger
              : activePressed
                ? colors.glassSurfacePressed
                : colors.glassSurface;

        if (variant === 'primary' || variant === 'destructive') {
          const disabledSolid = isBlocked && !loading;
          return (
            <Animated.View
              style={[
                styles.base,
                {
                  minHeight: metrics.minHeight,
                  paddingHorizontal: metrics.paddingHorizontal,
                  borderRadius: radii.chip,
                  backgroundColor: disabledSolid ? colors.surface2 : tintColor,
                  borderWidth: disabledSolid ? 1 : 0,
                  borderColor: disabledSolid ? colors.border : 'transparent',
                },
                animatedStyle,
                style,
              ]}
            >
              {renderContent()}
            </Animated.View>
          );
        }

        return (
          <Animated.View style={[animatedStyle, style]}>
            <GlassSurface
              borderRadius={radii.chip}
              interactive={!isBlocked}
              tintColor={tintColor}
              style={[
                styles.base,
                {
                  minHeight: metrics.minHeight,
                  paddingHorizontal: metrics.paddingHorizontal,
                },
              ]}
            >
              {renderContent()}
            </GlassSurface>
          </Animated.View>
        );
      }}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fullWidth: {
    width: '100%',
  },
  base: {
    minWidth: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  label: {
    textAlign: 'center',
  },
});
