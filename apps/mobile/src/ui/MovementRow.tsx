import { ArrowsLeftRight } from 'phosphor-react-native';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';
import { AmountText } from './AmountText';
import { CategoryIcon, resolveCategoryPair } from './CategoryIcon';
import { Text } from './Text';
import { usePrivacy } from './usePrivacy';

export interface MovementRowProps {
  title: string;
  subtitle?: string | null;
  amount: number;
  type: 'expense' | 'income' | 'transfer' | 'goal_deposit' | 'goal_withdrawal';
  iconName?: string;
  colorValue?: string;
  pendingSync?: boolean;
  hiddenAmount?: boolean;
  onPress?: () => void;
}

/** Single transaction row used in Home and Movements (SKILL.md § 4). */
export function MovementRow({
  title,
  subtitle,
  amount,
  type,
  iconName = 'DotsThreeCircle',
  colorValue,
  pendingSync = false,
  hiddenAmount,
  onPress,
}: MovementRowProps) {
  const { colors, isDark, spacing } = useTheme();
  const globalHidden = usePrivacy((s) => s.hidden);
  const isHidden = hiddenAmount ?? globalHidden;
  const pair = colorValue ? resolveCategoryPair(colorValue, isDark) : null;
  const amountType = type === 'income' || type === 'expense' ? type : 'neutral';

  const body = (
    <View style={styles.row}>
      <View style={[styles.left, { gap: spacing.sm }]}>
        <View
          style={[
            styles.iconBadge,
            { backgroundColor: pair ? pair.soft : colors.surface2 },
          ]}
        >
          {type === 'transfer' ? (
            <ArrowsLeftRight size={18} weight="duotone" color={colors.primary} />
          ) : (
            <CategoryIcon
              name={iconName}
              size={18}
              color={pair ? pair.fg : colors.primary}
            />
          )}
        </View>

        <View style={styles.textWrap}>
          <View style={styles.titleRow}>
            <Text variant="label" numberOfLines={1} style={styles.titleText}>
              {title}
            </Text>
            {pendingSync ? (
              <View
                accessibilityLabel="Pendiente de sincronizar"
                style={[styles.pendingDot, { backgroundColor: colors.inkMuted }]}
              />
            ) : null}
          </View>
          {subtitle ? (
            <Text variant="caption" color="inkMuted" numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>

      {isHidden ? (
        <Text variant="label" tabularNums>
          ••••
        </Text>
      ) : (
        <AmountText amount={amount} type={amountType} variant="label" />
      )}
    </View>
  );

  if (!onPress) return body;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={({ pressed }) => [{ opacity: pressed ? 0.72 : 1 }]}
    >
      {body}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 12,
  },
  iconBadge: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textWrap: {
    flex: 1,
    gap: 2,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  titleText: {
    flexShrink: 1,
  },
  pendingDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
});
