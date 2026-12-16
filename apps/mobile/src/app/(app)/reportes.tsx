import { formatCOP, type Period } from '@numis/shared';
import { CaretLeft, CaretRight } from 'phosphor-react-native';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Rect } from 'react-native-svg';

import { nextPeriod, previousPeriod, useReport } from '@/features/reports/hooks';
import { usePockets } from '@/features/transactions/hooks';
import { es } from '@/i18n/es';
import { useTheme } from '@/theme';
import {
  Card,
  CategoryIcon,
  Chip,
  Skeleton,
  TerracotaBackdrop,
  Text,
  resolveCategoryPair,
} from '@/ui';

function formatRangeLabel(period: Period, start: Date, end: Date): string {
  const fmt = new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'short' });
  if (period === 'day') return fmt.format(start);
  if (period === 'month') {
    return new Intl.DateTimeFormat('es-CO', { month: 'long', year: 'numeric' }).format(start);
  }
  return `${fmt.format(start)} – ${fmt.format(new Date(end.getTime() - 1))}`;
}

export default function ReportsScreen() {
  const { colors, isDark, radii, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const [period, setPeriod] = useState<Period>('month');
  const [anchorDate, setAnchorDate] = useState<Date>(() => new Date());
  const [pocketId, setPocketId] = useState<string | undefined>(undefined);

  const report = useReport(period, anchorDate, pocketId);
  const { pockets = [] } = usePockets();

  const income = report?.income ?? 0;
  const expense = report?.expense ?? 0;
  const balance = income - expense;

  const maxBar = Math.max(
    1,
    ...(report?.bars ?? []).flatMap((b) => [b.income, b.expense]),
  );

  const donutRadius = 46;
  const donutCirc = 2 * Math.PI * donutRadius;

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
        <Text variant="title">{es.reports.title}</Text>

        {/* Period selector + range stepper */}
        <View style={styles.periodHeader}>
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
                onPress={() => {
                  setPeriod(key);
                  setAnchorDate(new Date());
                }}
              />
            ))}
          </View>

          <View style={[styles.stepper, { gap: spacing.xs }]}>
            <Pressable
              onPress={() => setAnchorDate((d) => previousPeriod(period, d))}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Periodo anterior"
            >
              <CaretLeft size={18} color={colors.ink} />
            </Pressable>
            <Text variant="caption" color="inkMuted">
              {report ? formatRangeLabel(period, report.range.start, report.range.end) : '…'}
            </Text>
            <Pressable
              onPress={() => setAnchorDate((d) => nextPeriod(period, d))}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Periodo siguiente"
            >
              <CaretRight size={18} color={colors.ink} />
            </Pressable>
          </View>
        </View>

        {/* Pocket filter */}
        {pockets.length > 1 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={[styles.row, { gap: spacing.xs }]}>
              <Chip
                label={es.movements.filterAll}
                selected={pocketId === undefined}
                onPress={() => setPocketId(undefined)}
              />
              {pockets.map((p) => (
                <Chip
                  key={p.id}
                  label={p.name}
                  selected={pocketId === p.id}
                  onPress={() => setPocketId(p.id)}
                />
              ))}
            </View>
          </ScrollView>
        ) : null}

        {/* Summary card */}
        <Card style={{ gap: spacing.md }}>
          {report === undefined ? (
            <Skeleton height={110} />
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
                    Ingresos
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
                    Gastos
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

              <View style={styles.metaCol}>
                <Text variant="caption" color="inkMuted" tabularNums>
                  Promedio diario de gastos: {formatCOP(report.dailyAverage.expense)} ·{' '}
                  {report.count} movimientos
                </Text>
                {report.comparisonText ? (
                  <Text variant="caption" color="primary">
                    {report.comparisonText}
                  </Text>
                ) : null}
              </View>
            </>
          )}
        </Card>

        {/* Income vs Expense bars */}
        {report && report.bars.length > 0 ? (
          <Card style={{ gap: spacing.md }}>
            <Text variant="label" color="inkMuted">
              Ingresos vs Gastos
            </Text>
            <Svg width="100%" height={110} viewBox="0 0 320 110">
              {report.bars.map((bar, idx) => {
                const slot = 320 / report.bars.length;
                const bw = Math.max(3, Math.min(10, slot * 0.35));
                const x = idx * slot + (slot - bw * 2 - 2) / 2;
                const incH = Math.round((bar.income / maxBar) * 90);
                const expH = Math.round((bar.expense / maxBar) * 90);
                return (
                  <React.Fragment key={idx}>
                    {incH > 0 ? (
                      <Rect
                        x={x}
                        y={100 - incH}
                        width={bw}
                        height={incH}
                        rx={3}
                        fill={colors.income}
                      />
                    ) : null}
                    {expH > 0 ? (
                      <Rect
                        x={x + bw + 2}
                        y={100 - expH}
                        width={bw}
                        height={expH}
                        rx={3}
                        fill={colors.primary}
                      />
                    ) : null}
                  </React.Fragment>
                );
              })}
            </Svg>
          </Card>
        ) : null}

        {/* Expenses by category donut + list */}
        <Card style={{ gap: spacing.md }}>
          <Text variant="label" color="inkMuted">
            Gastos por categoría
          </Text>

          {report === undefined ? (
            <Skeleton height={100} />
          ) : report.byCategory.length === 0 ? (
            <Text variant="body" color="inkMuted">
              No hay gastos registrados en este periodo.
            </Text>
          ) : (
            <View style={{ gap: spacing.md }}>
              <View style={styles.donutWrap}>
                <Svg width={120} height={120} viewBox="0 0 120 120">
                  {(() => {
                    let offset = 0;
                    return report.byCategory.map((slice, idx) => {
                      const dash = (slice.percent / 100) * donutCirc;
                      const stroke = slice.category
                        ? resolveCategoryPair(slice.category.color, isDark).fg
                        : colors.inkMuted;
                      const el = (
                        <Circle
                          key={slice.categoryId ?? `none-${idx}`}
                          cx={60}
                          cy={60}
                          r={donutRadius}
                          fill="transparent"
                          stroke={stroke}
                          strokeWidth={14}
                          strokeDasharray={`${dash} ${donutCirc - dash}`}
                          strokeDashoffset={-offset}
                          transform="rotate(-90 60 60)"
                        />
                      );
                      offset += dash;
                      return el;
                    });
                  })()}
                </Svg>
              </View>

              <View style={{ gap: spacing.sm }}>
                {report.byCategory.map((slice, idx) => {
                  const pair = slice.category
                    ? resolveCategoryPair(slice.category.color, isDark)
                    : null;
                  return (
                    <View key={slice.categoryId ?? `cat-${idx}`} style={styles.catRow}>
                      <View style={[styles.row, { gap: spacing.sm, flex: 1 }]}>
                        <View
                          style={[
                            styles.iconBadge,
                            { backgroundColor: pair ? pair.soft : colors.surface2 },
                          ]}
                        >
                          <CategoryIcon
                            name={slice.category?.icon ?? 'DotsThreeCircle'}
                            size={16}
                            color={pair ? pair.fg : colors.inkMuted}
                          />
                        </View>
                        <Text variant="label" numberOfLines={1}>
                          {slice.category?.name ?? 'Sin categoría'}
                        </Text>
                      </View>
                      <View style={[styles.row, { gap: spacing.sm }]}>
                        <Text variant="caption" color="inkMuted" tabularNums>
                          {slice.percent}%
                        </Text>
                        <Text variant="label" tabularNums>
                          {formatCOP(slice.amount)}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>
          )}
        </Card>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  periodHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 10,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stepper: {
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
  metaCol: {
    gap: 4,
  },
  donutWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  catRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
