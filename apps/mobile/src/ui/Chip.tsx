import * as Haptics from 'expo-haptics';
import React from 'react';
import { Platform, Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme';
import { Text } from './Text';

export interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: React.ReactNode;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

export function Chip({
  label,
  selected = false,
  onPress,
  icon,
  accessibilityLabel,
  style,
}: ChipProps) {
  const { colors, radii, spacing } = useTheme();

  const handlePress = () => {
    if (!onPress) return;
    if (Platform.OS !== 'web') void Haptics.selectionAsync();
    onPress();
  };

  const webGlass =
    Platform.OS === 'web'
      ? ({
          backdropFilter: 'blur(14px) saturate(150%)',
          WebkitBackdropFilter: 'blur(14px) saturate(150%)',
        } as unknown as ViewStyle)
      : undefined;

  return (
    <Pressable
      onPress={handlePress}
      disabled={!onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected }}
      style={({ pressed }) => [
        styles.chip,
        {
          borderRadius: radii.chip,
          paddingHorizontal: spacing.md,
          paddingVertical: spacing.sm,
          gap: spacing.xs,
          backgroundColor: selected ? colors.primarySoft : colors.glassSurface,
          borderColor: selected ? colors.primary : colors.glassBorder,
          opacity: pressed ? 0.85 : 1,
        },
        webGlass,
        style,
      ]}
    >
      {icon}
      <Text variant="label" color={selected ? 'primary' : 'ink'}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
});
