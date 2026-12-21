import { formatCOP, type Period } from '@numis/shared';
import { router } from 'expo-router';
import { CalendarBlank, CaretLeft, CaretRight, ChartPieSlice } from 'phosphor-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Rect } from 'react-native-svg';

import { nextPeriod, previousPeriod, useReport } from '@/features/reports/hooks';
import { useMovements, usePockets } from '@/features/transactions/hooks';
import { es } from '@/i18n/es';
import { useTheme } from '@/theme';
import {
  Card,
  CategoryIcon,
  Chip,
  DatePickerSheet,
  EmptyState,
  MovementRow,
  ScreenHeader,
  SegmentedControl,
  Sheet,
  Skeleton,
  TerracotaBackdrop,
  Text,
  resolveCategoryPair,
  toIsoDate,
  usePrivacy,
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
  const [selectedCategory, setSelectedCategory] = useState<{
    id: string | null;
    name: string;
  } | null>(null);

  const report = useReport(period, anchorDate, pocketId);
  const { pockets = [] } = usePockets();
  const hidden = usePrivacy((s) => s.hidden);
  const [datePickerOpen, setDatePickerOpen] = useState(false);

  const categoryExpenseGroups = useMovements(
    selectedCategory && report
      ? {
          from: report.range.start.toISOString(),
          to: report.range.end.toISOString(),
          pocketId,
          categoryId: selectedCategory.id ?? undefined,
          types: ['expense'],
        }
      : { limit: 0 },
  );

  const selectedCategoryItems = useMemo(() => {
    if (!selectedCategory || !categoryExpenseGroups) return [];
    const all = categoryExpenseGroups.flatMap((g) => g.items);
    if (selectedCategory.id === null) {
      return all.filter((tx) => tx.category_id === null);
    }
    return all;
  }, [selectedCategory, categoryExpenseGroups]);

  const income = report?.income ?? 0;
  const expense = report?.expense ?? 0;
  const balance = income - expense;

  const maxBar = Math.max(1, ...(report?.bars ?? []).flatMap((b) => [b.income, b.expense]));

  const donutRadius = 54;
  const donutCirc = 2 * Math.PI * donutRadius;

  const barLabels = useMemo(() => {
    if (!report || report.bars.length === 0) return [];
    const formatBar = (start: Date): string => {
      if (period === 'day') return `${start.getHours()}h`;
      if (period === 'week') {
        return new Intl.DateTimeFormat('es-CO', { weekday: 'short' })
          .format(start)
          .replaceAll('.', '');
      }
      return String(start.getDate());
    };
    const count = report.bars.length;
    if (count <= 7) {
      return report.bars.map((b) => formatBar(b.start));
    }
    const step = Math.ceil(count / 5);
    return report.bars.map((b, i) =>
      i === 0 || i === count - 1 || i % step === 0 ? formatBar(b.start) : '',
    );
  }, [report, period]);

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
        <ScreenHeader title={es.reports.title} />

        {/* Comparative phrase at the top */}
        {report?.comparisonText ? (
          <View
            style={[
              styles.comparisonBanner,
              {
                backgroundColor: colors.primarySoft,
                borderRadius: radii.button,
                paddingHorizontal: spacing.md,
                paddingVertical: spacing.sm,
              },
            ]}
          >
            <Text variant="label" color="primary">
              {report.comparisonText}
            </Text>
          </View>
        ) : null}

        {/* Period selector + range stepper */}
        <View style={{ gap: spacing.sm }}>
          <SegmentedControl<Period>
            options={[
              { value: 'day', label: es.reports.day },
              { value: 'week', label: es.reports.week },
              { value: 'month', label: es.reports.month },
            ]}
            value={period}
            onChange={(next) => {
              setPeriod(next);
              setAnchorDate(new Date());
            }}
          />

          <View style={styles.stepperRow}>
            <Pressable
              onPress={() => setAnchorDate((d) => previousPeriod(period, d))}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Periodo anterior"
              style={styles.stepperBtn}
            >
              <CaretLeft size={18} color={colors.ink} />
            </Pressable>
            <Pressable
              onPress={() => setDatePickerOpen(true)}
              accessibilityRole="button"
              accessibilityLabel="Elegir fecha del reporte"
              style={[styles.row, { gap: 6, paddingVertical: 6, paddingHorizontal: 10 }]}
            >
              <CalendarBlank size={16} color={colors.primary} />
              <Text variant="label" color="ink" numberOfLines={1}>
                {report ? formatRangeLabel(period, report.range.start, report.range.end) : '…'}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setAnchorDate((d) => nextPeriod(period, d))}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Periodo siguiente"
              style={styles.stepperBtn}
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
                  <Text
                    variant="heading"
                    color="income"
                    tabularNums
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.5}
                  >
                    {hidden ? '••••••' : formatCOP(income, 'plus')}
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
                  <Text
                    variant="heading"
                    color="ink"
                    tabularNums
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.5}
                  >
                    {hidden ? '••••••' : formatCOP(expense, 'minus')}
                  </Text>
                </View>
              </View>

              <View style={styles.balanceRow}>
                <Text variant="label" color="inkMuted">
                  Balance
                </Text>
                <Text variant="heading" color={balance >= 0 ? 'income' : 'ink'} tabularNums>
                  {hidden
                    ? '••••••'
                    : formatCOP(Math.abs(balance), balance >= 0 ? 'plus' : 'minus')}
                </Text>
              </View>

              <Text variant="caption" color="inkMuted" tabularNums>
                Promedio diario de gastos:{' '}
                {hidden ? '••••' : formatCOP(report.dailyAverage.expense)} · {report.count}{' '}
                movimientos
              </Text>
            </>
          )}
        </Card>

        {/* Income vs Expense bars with legend & day labels */}
        {report && report.bars.length > 0 ? (
          <Card style={{ gap: spacing.md }}>
            <View style={styles.barsHeader}>
              <Text variant="label" color="inkMuted">
                Ingresos vs Gastos
              </Text>
              <View style={[styles.row, { gap: spacing.md }]}>
                <View style={[styles.row, { gap: 6 }]}>
                  <View style={[styles.legendDot, { backgroundColor: colors.income }]} />
                  <Text variant="caption" color="inkMuted">
                    Ingresos
                  </Text>
                </View>
                <View style={[styles.row, { gap: 6 }]}>
                  <View style={[styles.legendDot, { backgroundColor: colors.primary }]} />
                  <Text variant="caption" color="inkMuted">
                    Gastos
                  </Text>
                </View>
              </View>
            </View>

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

            <View style={styles.barLabelsRow}>
              {barLabels.map((lbl, idx) => (
                <Text
                  key={idx}
                  variant="micro"
                  color="inkMuted"
                  tabularNums
                  style={styles.barLabelCell}
                  numberOfLines={1}
                >
                  {lbl}
                </Text>
              ))}
            </View>
          </Card>
        ) : null}

        {/* Expenses by category donut (with total inside) + tappable category list */}
        <Card style={{ gap: spacing.md }}>
          <View style={styles.barsHeader}>
            <Text variant="label" color="inkMuted">
              Gastos por categoría
            </Text>
            {report && report.byCategory.length > 0 ? (
              <Text variant="caption" color="inkMuted">
                Toca una para ver gastos
              </Text>
            ) : null}
          </View>

          {report === undefined ? (
            <Skeleton height={120} />
          ) : report.byCategory.length === 0 ? (
            <EmptyState
              icon={<ChartPieSlice size={28} color={colors.inkMuted} />}
              title="Sin gastos en este periodo"
              description="Cuando registres gastos verás aquí el reparto por categoría."
            />
          ) : (
            <View style={{ gap: spacing.md }}>
              <View style={styles.donutWrap}>
                <View style={styles.donutBox}>
                  <Svg width={144} height={144} viewBox="0 0 144 144">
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
                            cx={72}
                            cy={72}
                            r={donutRadius}
                            fill="transparent"
                            stroke={stroke}
                            strokeWidth={14}
                            strokeDasharray={`${dash} ${donutCirc - dash}`}
                            strokeDashoffset={-offset}
                            transform="rotate(-90 72 72)"
                          />
                        );
                        offset += dash;
                        return el;
                      });
                    })()}
                  </Svg>
                  <View style={styles.donutCenter} pointerEvents="none">
                    <Text variant="micro" color="inkMuted">
                      Total
                    </Text>
                    <Text variant="label" tabularNums numberOfLines={1}>
                      {hidden ? '••••' : formatCOP(expense)}
                    </Text>
                  </View>
                </View>
              </View>

              <View style={{ gap: spacing.xs }}>
                {report.byCategory.map((slice, idx) => {
                  const pair = slice.category
                    ? resolveCategoryPair(slice.category.color, isDark)
                    : null;
                  const catName = slice.category?.name ?? 'Sin categoría';
                  return (
                    <Pressable
                      key={slice.categoryId ?? `cat-${idx}`}
                      onPress={() => setSelectedCategory({ id: slice.categoryId, name: catName })}
                      style={[
                        styles.catRow,
                        { paddingVertical: 8, paddingHorizontal: 6, borderRadius: radii.button },
                      ]}
                    >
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
                        <Text variant="label" numberOfLines={1} style={{ flexShrink: 1 }}>
                          {catName}
                        </Text>
                      </View>
                      <View style={[styles.row, { gap: spacing.sm }]}>
                        <Text variant="caption" color="inkMuted" tabularNums>
                          {slice.percent}%
                        </Text>
                        <Text variant="label" tabularNums>
                          {hidden ? '••••' : formatCOP(slice.amount)}
                        </Text>
                        <CaretRight size={14} color={colors.inkMuted} />
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          )}
        </Card>
      </ScrollView>

      {/* Category expenses sheet */}
      <Sheet visible={selectedCategory !== null} onClose={() => setSelectedCategory(null)}>
        <View style={{ gap: spacing.md, maxHeight: 420 }}>
          <Text variant="heading">Gastos en {selectedCategory?.name ?? ''}</Text>
          {selectedCategoryItems.length === 0 ? (
            <Text variant="body" color="inkMuted">
              No hay movimientos en esta categoría para este periodo.
            </Text>
          ) : (
            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={{ gap: spacing.xs }}>
                {selectedCategoryItems.map((tx) => (
                  <MovementRow
                    key={tx.id}
                    title={tx.note?.trim() || selectedCategory?.name || 'Gasto'}
                    subtitle={tx.occurred_at.slice(0, 10)}
                    amount={tx.amount}
                    type={tx.type}
                    onPress={() => {
                      setSelectedCategory(null);
                      router.push(`/(app)/movimiento/${tx.id}` as never);
                    }}
                  />
                ))}
              </View>
            </ScrollView>
          )}
        </View>
      </Sheet>

      <DatePickerSheet
        visible={datePickerOpen}
        onClose={() => setDatePickerOpen(false)}
        title="Fecha del reporte"
        value={toIsoDate(anchorDate)}
        allowClear={false}
        onChange={(iso) => {
          if (!iso) return;
          const next = new Date(`${iso}T12:00:00`);
          if (!Number.isNaN(next.getTime())) {
            setAnchorDate(next);
          }
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  comparisonBanner: {
    alignSelf: 'flex-start',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  stepperBtn: {
    padding: 4,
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
  barsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  barLabelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  barLabelCell: {
    flex: 1,
    textAlign: 'center',
  },
  donutWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  donutBox: {
    width: 144,
    height: 144,
    alignItems: 'center',
    justifyContent: 'center',
  },
  donutCenter: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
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
