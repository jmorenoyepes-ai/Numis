import { PencilSimple, Trash } from 'phosphor-react-native';
import React, { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from '@/theme';

export interface SwipeableRowProps {
  children: React.ReactNode;
  onEdit?: () => void;
  onDelete?: () => void;
}

const ACTION_WIDTH = 104;

/** Swipe-left row revealing Edit and Delete actions (SKILL.md § 4). */
export function SwipeableRow({ children, onEdit, onDelete }: SwipeableRowProps) {
  const { colors, radii } = useTheme();
  const reducedMotion = useReducedMotion();
  const translateX = useSharedValue(0);

  const pan = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetX([-12, 12])
        .onUpdate((e) => {
          const clamped = Math.max(-ACTION_WIDTH, Math.min(0, e.translationX));
          translateX.set(clamped);
        })
        .onEnd((e) => {
          const open = e.translationX < -44 || e.velocityX < -300;
          translateX.set(
            withTiming(open ? -ACTION_WIDTH : 0, { duration: reducedMotion ? 100 : 180 }),
          );
        }),
    [reducedMotion, translateX],
  );

  const rowStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const close = () => {
    translateX.set(withTiming(0, { duration: 150 }));
  };

  return (
    <View style={styles.container}>
      <View style={styles.actions}>
        {onEdit ? (
          <Pressable
            onPress={() => {
              close();
              onEdit();
            }}
            accessibilityRole="button"
            accessibilityLabel="Editar"
            style={[
              styles.actionBtn,
              { backgroundColor: colors.surface2, borderRadius: radii.button },
            ]}
          >
            <PencilSimple size={18} color={colors.ink} />
          </Pressable>
        ) : null}

        {onDelete ? (
          <Pressable
            onPress={() => {
              close();
              onDelete();
            }}
            accessibilityRole="button"
            accessibilityLabel="Eliminar"
            style={[
              styles.actionBtn,
              { backgroundColor: colors.danger, borderRadius: radii.button },
            ]}
          >
            <Trash size={18} color={colors.onPrimary} />
          </Pressable>
        ) : null}
      </View>

      <GestureDetector gesture={pan}>
        <Animated.View style={[{ backgroundColor: colors.surface }, rowStyle]}>
          {children}
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    overflow: 'hidden',
  },
  actions: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: ACTION_WIDTH,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 6,
    paddingRight: 4,
  },
  actionBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
