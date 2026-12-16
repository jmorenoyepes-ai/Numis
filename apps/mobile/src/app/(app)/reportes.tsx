import { formatCOP } from '@numis/shared';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useHome } from '@/features/transactions/hooks';
import { es } from '@/i18n/es';
import { useTheme } from '@/theme';
import { Card, Chip, Skeleton, TerracotaBackdrop, Text } from '@/ui';

export default function ReportsScreen() {
  const { colors, radii, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const home = useHome();
  const [period, setPeriod] = useState<'day' | 'week' | 'month'>('month');

  const income = home?.month.income ?? 0;
  const expense = home?.month.expense ?? 0;
  const balance = income - expense;

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      <TerracotaBackdrop />
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + spacing.lg,
          paddingBottom: insets.bottom + 110,
          paddingHorizontal: spacing.screen,
          gap: spacing.lg,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ gap: 4 }}>
          <Text variant="title">{es.reports.title}</Text>
          <Text variant="body" color="inkMuted">
            {es.reports.subtitle}
          </Text>
        </View>

        <View style={[styles.row, { gap: spacing.xs }]}>
          {(
            [
              ['day', es.reports.day],
              ['week', es.reports.week],
              ['month', es.reports.month],
            ] as const
          ).map(([key, label]) => (
            <Chip
              key={key}
              label={label}
              selected={period === key}
              onPress={() => setPeriod(key)}
            />
          ))}
        </View>

        <Card style={{ gap: spacing.md }}>
          {home === undefined ? (
            <Skeleton height={88} />
          ) : (
            <>
              <View style={[styles.row, { gap: spacing.sm }]}>
                <View
                  style={[
                    styles.statBox,
                    { backgroundColor: colors.incomeSoft, borderRadius: radii.button },
                  ]}
                >
                  <Text variant="caption" color="income">
                    {es.home.monthIn}
                  </Text>
                  <Text variant="heading" color="income" tabularNums>
                    {formatCOP(income, 'plus')}
                  </Text>
                </View>

                <View
                  style={[
                    styles.statBox,
                    { backgroundColor: colors.surface2, borderRadius: radii.button },
                  ]}
                >
                  <Text variant="caption" color="inkMuted">
                    {es.home.monthOut}
                  </Text>
                  <Text variant="heading" color="ink" tabularNums>
                    {formatCOP(expense, 'minus')}
                  </Text>
                </View>
              </View>

              <View style={styles.balanceRow}>
                <Text variant="label" color="inkMuted">
                  Balance
                </Text>
                <Text
                  variant="heading"
                  color={balance >= 0 ? 'income' : 'ink'}
                  tabularNums
                >
                  {formatCOP(Math.abs(balance), balance >= 0 ? 'plus' : 'minus')}
                </Text>
              </View>
            </>
          )}
        </Card>

        <Card style={{ gap: spacing.xs }}>
          <Text variant="caption" color="inkMuted">
            {es.reports.phaseNote}
          </Text>
        </Card>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statBox: {
    flex: 1,
    padding: 14,
    gap: 4,
  },
  balanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 4,
  },
});
