import { GlassView, isGlassEffectAPIAvailable } from 'expo-glass-effect';
import * as Haptics from 'expo-haptics';
import React from 'react';
import { Platform, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from '@/theme';
import { Text } from './Text';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost';

export interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  haptic?: boolean;
  icon?: React.ReactNode;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
}

const PRESS_DURATION_MS = 120;
const canUseNativeGlass = isGlassEffectAPIAvailable();

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  haptic = true,
  icon,
  accessibilityLabel,
  accessibilityHint,
  style,
}: ButtonProps) {
  const { colors, isDark, spacing } = useTheme();
  const reducedMotion = useReducedMotion();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    if (disabled || reducedMotion) return;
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
    if (disabled) return;
    if (haptic && Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    onPress();
  };

  const textColor = variant === 'primary' ? 'onPrimary' : variant === 'ghost' ? 'primary' : 'ink';

  const webGlass =
    Platform.OS === 'web' && variant !== 'ghost'
      ? ({
          backdropFilter: 'blur(18px) saturate(165%)',
          WebkitBackdropFilter: 'blur(18px) saturate(165%)',
          boxShadow:
            variant === 'primary'
              ? '0 6px 18px rgba(168, 75, 37, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.35)'
              : '0 4px 14px rgba(36, 24, 17, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.72)',
        } as unknown as ViewStyle)
      : undefined;

  const getVisualStyle = (pressed: boolean): ViewStyle => {
    if (variant === 'primary') {
      return {
        backgroundColor: pressed
          ? colors.primaryPressed
          : isDark
            ? 'rgba(224, 122, 79, 0.9)'
            : 'rgba(168, 75, 37, 0.9)',
        borderColor: isDark ? 'rgba(255, 255, 255, 0.28)' : 'rgba(255, 255, 255, 0.36)',
        borderWidth: 1,
      };
    }
    if (variant === 'secondary') {
      return {
        backgroundColor: pressed ? colors.glassSurfacePressed : colors.glassSurface,
        borderColor: isDark ? 'rgba(245, 237, 228, 0.22)' : 'rgba(255, 255, 255, 0.78)',
        borderWidth: 1,
      };
    }
    return {
      backgroundColor: pressed ? colors.glassSurface : 'transparent',
      borderColor: pressed ? colors.glassBorder : 'transparent',
      borderWidth: 1,
    };
  };

  return (
    <Pressable
      onPress={handlePress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
    >
      {({ pressed }) => {
        const containerStyle = [
          styles.base,
          {
            borderRadius: 999,
            paddingHorizontal: spacing.xl,
            paddingVertical: 13,
            opacity: disabled ? 0.45 : 1,
          },
          getVisualStyle(pressed && !disabled),
          webGlass,
          animatedStyle,
          style,
        ];

        if (canUseNativeGlass && variant !== 'ghost') {
          return (
            <Animated.View style={[styles.glassOuter, animatedStyle, style]}>
              <GlassView
                glassEffectStyle="regular"
                isInteractive={!disabled}
                tintColor={
                  variant === 'primary'
                    ? pressed
                      ? colors.primaryPressed
                      : colors.primary
                    : colors.glassSurface
                }
                colorScheme={isDark ? 'dark' : 'light'}
                style={[
                  styles.base,
                  {
                    borderRadius: 999,
                    paddingHorizontal: spacing.xl,
                    paddingVertical: 13,
                    opacity: disabled ? 0.45 : 1,
                    borderWidth: 1,
                    borderColor:
                      variant === 'primary'
                        ? 'rgba(255, 255, 255, 0.32)'
                        : colors.glassBorder,
                  },
                ]}
              >
                <Text variant="label" color={textColor} style={styles.label}>
                  {label}
                </Text>
                {icon}
              </GlassView>
            </Animated.View>
          );
        }

        return (
          <Animated.View style={containerStyle}>
            {variant !== 'ghost' ? (
              <View
                pointerEvents="none"
                style={[
                  styles.specularEdge,
                  {
                    backgroundColor:
                      variant === 'primary'
                        ? 'rgba(255, 255, 255, 0.24)'
                        : 'rgba(255, 255, 255, 0.55)',
                  },
                ]}
              />
            ) : null}
            <Text variant="label" color={textColor} style={styles.label}>
              {label}
            </Text>
            {icon}
          </Animated.View>
        );
      }}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  glassOuter: {
    borderRadius: 999,
    overflow: 'hidden',
  },
  base: {
    minHeight: 48,
    minWidth: 48,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  specularEdge: {
    position: 'absolute',
    top: 1,
    left: 18,
    right: 18,
    height: 1,
    borderRadius: 1,
  },
  label: {
    textAlign: 'center',
  },
});
