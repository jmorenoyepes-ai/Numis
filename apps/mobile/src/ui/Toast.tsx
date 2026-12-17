import * as Haptics from 'expo-haptics';
import React, { useEffect, useMemo, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme';
import { Text } from './Text';

export interface ToastProps {
  visible: boolean;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  onDismiss: () => void;
  durationMs?: number;
  bottomOffset?: number;
}

const TOAST_OFFSET = 120;
const ANIM_MS = 300;

export function Toast({
  visible,
  message,
  actionLabel,
  onAction,
  onDismiss,
  durationMs = 5000,
  bottomOffset = 0,
}: ToastProps) {
  const { colors, radii, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();

  const [mounted, setMounted] = useState(visible);
  if (visible && !mounted) {
    setMounted(true);
  }

  const translateY = useSharedValue(reducedMotion ? 0 : TOAST_OFFSET);
  const opacity = useSharedValue(0);

  const swipeDown = useMemo(
    () =>
      Gesture.Pan()
        .onUpdate((event) => {
          if (event.translationY > 0) {
            translateY.set(event.translationY);
          }
        })
        .onEnd((event) => {
          if (event.translationY > 36 || event.velocityY > 400) {
            runOnJS(onDismiss)();
          } else {
            translateY.set(withTiming(0, { duration: 180 }));
          }
        }),
    [onDismiss, translateY]
  );

  useEffect(() => {
    if (visible) {
      if (Platform.OS !== 'web') {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      if (reducedMotion) {
        translateY.set(0);
        opacity.set(withTiming(1, { duration: 180 }));
      } else {
        translateY.set(TOAST_OFFSET);
        translateY.set(withTiming(0, { duration: ANIM_MS, easing: Easing.out(Easing.cubic) }));
        opacity.set(withTiming(1, { duration: 220 }));
      }
    } else if (mounted) {
      if (reducedMotion) {
        opacity.set(
          withTiming(0, { duration: 150 }, (finished) => {
            if (finished) runOnJS(setMounted)(false);
          })
        );
      } else {
        translateY.set(
          withTiming(
            TOAST_OFFSET,
            { duration: ANIM_MS, easing: Easing.in(Easing.cubic) },
            (finished) => {
              if (finished) runOnJS(setMounted)(false);
            }
          )
        );
        opacity.set(withTiming(0, { duration: ANIM_MS }));
      }
    }
  }, [visible, mounted, reducedMotion, translateY, opacity]);

  useEffect(() => {
    if (!visible || durationMs <= 0) return;
    const timer = setTimeout(onDismiss, durationMs);
    return () => clearTimeout(timer);
  }, [visible, durationMs, onDismiss]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
    opacity: opacity.value,
  }));

  if (!mounted) {
    return null;
  }

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.wrapper,
        {
          bottom: Math.max(insets.bottom, spacing.lg) + bottomOffset,
          paddingHorizontal: spacing.screen,
        },
      ]}
    >
      <GestureDetector gesture={swipeDown}>
        <Animated.View
          accessibilityLiveRegion="polite"
          style={[
            styles.toast,
            {
              backgroundColor: colors.ink,
              borderRadius: radii.button,
              paddingVertical: spacing.md,
              paddingHorizontal: spacing.lg,
            },
            animatedStyle,
          ]}
        >
          <Text
            variant="label"
            style={[styles.message, { color: colors.bg }]}
            numberOfLines={2}
          >
            {message}
          </Text>
          {actionLabel && onAction ? (
            <Pressable
              onPress={() => {
                onAction();
                onDismiss();
              }}
              accessibilityRole="button"
              accessibilityLabel={actionLabel}
              style={({ pressed }) => [
                styles.actionBtn,
                { paddingHorizontal: spacing.sm, opacity: pressed ? 0.7 : 1 },
              ]}
            >
              <Text variant="label" color="primary">
                {actionLabel}
              </Text>
            </Pressable>
          ) : null}
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 100,
  },
  toast: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  message: {
    flex: 1,
  },
  actionBtn: {
    minHeight: 44,
    minWidth: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
