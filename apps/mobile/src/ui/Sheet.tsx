import React, { useEffect, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme';
import { Text } from './Text';

export interface SheetProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
}

const SHEET_DISMISS_OFFSET = 420;
const DRAG_CLOSE_DISTANCE = 80;
const DRAG_CLOSE_VELOCITY = 600;

export function Sheet({ visible, onClose, title, children }: SheetProps) {
  const { colors, radii, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();

  const [mounted, setMounted] = useState(visible);
  if (visible && !mounted) {
    setMounted(true);
  }

  const translateY = useSharedValue(reducedMotion ? 0 : SHEET_DISMISS_OFFSET);
  const backdropOpacity = useSharedValue(0);

  const panGesture = useMemo(
    () =>
      Gesture.Pan()
        .onUpdate((event) => {
          if (event.translationY > 0) {
            translateY.set(event.translationY);
          }
        })
        .onEnd((event) => {
          if (event.translationY > DRAG_CLOSE_DISTANCE || event.velocityY > DRAG_CLOSE_VELOCITY) {
            runOnJS(onClose)();
          } else {
            translateY.set(
              reducedMotion ? 0 : withSpring(0, { damping: 28, stiffness: 320, mass: 0.8 }),
            );
          }
        }),
    [onClose, reducedMotion, translateY],
  );

  useEffect(() => {
    if (visible) {
      if (reducedMotion) {
        translateY.set(0);
        backdropOpacity.set(withTiming(1, { duration: 180 }));
      } else {
        translateY.set(SHEET_DISMISS_OFFSET);
        translateY.set(withSpring(0, { damping: 28, stiffness: 320, mass: 0.8 }));
        backdropOpacity.set(withTiming(1, { duration: 220, easing: Easing.out(Easing.quad) }));
      }
    } else if (mounted) {
      if (reducedMotion) {
        backdropOpacity.set(
          withTiming(0, { duration: 150 }, (finished) => {
            if (finished) runOnJS(setMounted)(false);
          }),
        );
      } else {
        translateY.set(
          withTiming(SHEET_DISMISS_OFFSET, {
            duration: 240,
            easing: Easing.in(Easing.quad),
          }),
        );
        backdropOpacity.set(
          withTiming(0, { duration: 220 }, (finished) => {
            if (finished) runOnJS(setMounted)(false);
          }),
        );
      }
    }
  }, [visible, mounted, reducedMotion, translateY, backdropOpacity]);

  const sheetAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
    opacity: reducedMotion ? backdropOpacity.value : 1,
  }));

  const backdropAnimatedStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
  }));

  if (!mounted) {
    return null;
  }

  return (
    <Modal
      visible={mounted}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <GestureHandlerRootView style={styles.root}>
        <Animated.View style={[styles.backdrop, backdropAnimatedStyle]}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Cerrar hoja"
          />
        </Animated.View>

        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.root}
          pointerEvents="box-none"
        >
          <Animated.View
            style={[
              styles.sheet,
              {
                backgroundColor: colors.surface,
                borderTopLeftRadius: radii.sheet,
                borderTopRightRadius: radii.sheet,
                borderColor: colors.border,
                paddingHorizontal: spacing.screen,
                paddingBottom: Math.max(insets.bottom, spacing.xl),
              },
              sheetAnimatedStyle,
            ]}
          >
            {/* Only the top zone drags the sheet closed: the body belongs to its ScrollView, so a
                  long form scrolls instead of closing the sheet. */}
            <GestureDetector gesture={panGesture}>
              <View
                style={{ paddingTop: spacing.md, paddingBottom: title ? spacing.md : spacing.xs }}
                accessibilityHint="Desliza hacia abajo para cerrar"
              >
                <View style={[styles.handle, { backgroundColor: colors.border }]} />
                {title ? (
                  <Text variant="heading" numberOfLines={2}>
                    {title}
                  </Text>
                ) : null}
              </View>
            </GestureDetector>
            <ScrollView
              bounces={false}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              style={styles.scrollBody}
            >
              {children}
            </ScrollView>
          </Animated.View>
        </KeyboardAvoidingView>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(26, 20, 17, 0.45)',
  },
  sheet: {
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    maxHeight: '90%',
  },
  scrollBody: {
    flexGrow: 0,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 16,
  },
});
