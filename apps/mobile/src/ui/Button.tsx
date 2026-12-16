import * as Haptics from 'expo-haptics';
import React from 'react';
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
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
  const { colors, radii, spacing } = useTheme();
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
      })
    );
  };

  const handlePressOut = () => {
    if (reducedMotion) return;
    scale.set(
      withTiming(1, {
        duration: PRESS_DURATION_MS,
        easing: Easing.out(Easing.quad),
      })
    );
  };

  const handlePress = () => {
    if (disabled) return;
    if (haptic) {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    onPress();
  };

  const getContainerColors = (pressed: boolean) => {
    if (variant === 'primary') {
      return {
        backgroundColor: pressed ? colors.primaryPressed : colors.primary,
        borderColor: colors.glassBorder,
        borderWidth: 1,
      };
    }
    if (variant === 'secondary') {
      return {
        backgroundColor: pressed ? colors.glassSurfacePressed : colors.glassSurface,
        borderColor: colors.glassBorder,
        borderWidth: 1,
      };
    }
    return {
      backgroundColor: pressed ? colors.surface2 : 'transparent',
      borderColor: 'transparent',
      borderWidth: 0,
    };
  };

  const textColor = variant === 'primary' ? 'onPrimary' : variant === 'ghost' ? 'primary' : 'ink';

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
      {({ pressed }) => (
        <Animated.View
          style={[
            styles.base,
            {
              borderRadius: radii.button,
              paddingHorizontal: spacing.xl,
              paddingVertical: spacing.md,
              opacity: disabled ? 0.45 : 1,
            },
            getContainerColors(pressed && !disabled),
            animatedStyle,
            style,
          ]}
        >
          <Text variant="label" color={textColor} style={styles.label}>
            {label}
          </Text>
          {icon}
        </Animated.View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 44,
    minWidth: 44,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    textAlign: 'center',
  },
});
