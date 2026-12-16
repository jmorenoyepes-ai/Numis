import { CaretRight } from 'phosphor-react-native';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';
import { Text } from './Text';

export interface ListRowProps {
  title: string;
  subtitle?: string;
  left?: React.ReactNode;
  right?: React.ReactNode;
  showChevron?: boolean;
  onPress?: () => void;
}

/** Standard settings/list row with >=44px touch target (SKILL.md § 4). */
export function ListRow({
  title,
  subtitle,
  left,
  right,
  showChevron = false,
  onPress,
}: ListRowProps) {
  const { colors, spacing } = useTheme();

  const content = (
    <View style={[styles.row, { gap: spacing.sm }]}>
      {left ? <View>{left}</View> : null}
      <View style={styles.textWrap}>
        <Text variant="body" numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="caption" color="inkMuted" numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right ? <View>{right}</View> : null}
      {showChevron ? <CaretRight size={16} color={colors.inkMuted} /> : null}
    </View>
  );

  if (!onPress) return content;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={({ pressed }) => [{ opacity: pressed ? 0.72 : 1 }]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  textWrap: {
    flex: 1,
    gap: 2,
  },
});
