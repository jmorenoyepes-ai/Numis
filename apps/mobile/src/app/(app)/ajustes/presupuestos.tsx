import { formatCOP } from '@numis/shared';
import { router } from 'expo-router';
import { ChartPieSlice, Plus, Warning } from 'phosphor-react-native';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useBudgetsPreview } from '@/features/smart/useSmartPreview';
import { useCategories } from '@/features/transactions/hooks';
import { useTheme } from '@/theme';
import {
  AmountField,
  Button,
  Card,
  CategoryIcon,
  Chip,
  EmptyState,
  ProgressBar,
  ScreenHeader,
  SegmentedControl,
  Sheet,
  TerracotaBackdrop,
  Text,
  resolveCategoryPair,
} from '@/ui';

export default function BudgetsScreen() {
  const { colors, isDark, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const { items, addBudget } = useBudgetsPreview();
  const { categories = [] } = useCategories('expense');

  const [open, setOpen] = useState(false);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [limit, setLimit] = useState(0);
  const [period, setPeriod] = useState<'weekly' | 'monthly'>('monthly');

  const activeCategory =
    categories.find((c) => c.id === selectedCategoryId) ?? categories[0] ?? null;

  const handleCreate = () => {
    if (!activeCategory || limit <= 0) return;
    addBudget({ categoryName: activeCategory.name, limit, period });
    setSelectedCategoryId(null);
    setLimit(0);
    setOpen(false);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      <TerracotaBackdrop />
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + spacing.lg,
          paddingBottom: insets.bottom + spacing.xxl,
          paddingHorizontal: spacing.screen,
          gap: spacing.lg,
        }}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          title="Presupuestos"
          onBack={() => router.back()}
          action={
            <Button
              label="Nuevo"
              size="sm"
              variant="primary"
              onPress={() => setOpen(true)}
              icon={<Plus size={16} color={colors.onPrimary} />}
            />
          }
        />

        {items.length === 0 ? (
          <EmptyState
            icon={<ChartPieSlice size={28} color={colors.primary} />}
            title="Sin presupuestos aún"
            description="Pon un tope semanal o mensual por categoría y te avisamos cuando llegues al 80 %."
            actionLabel="Crear presupuesto"
            onAction={() => setOpen(true)}
          />
        ) : (
          items.map((item) => {
            const ratio = item.limit > 0 ? item.spent / item.limit : 0;
            const pct = Math.round(ratio * 100);
            const exceeded = pct >= 100;
            const nearLimit = pct >= 80 && !exceeded;
            const barColor = exceeded
              ? colors.danger
              : nearLimit
                ? colors.warning
                : colors.primary;

            return (
              <Card key={item.id} style={{ gap: spacing.sm }}>
                <View style={styles.rowBetween}>
                  <View>
                    <Text variant="heading">{item.categoryName}</Text>
                    <Text variant="caption" color="inkMuted">
                      {item.period === 'monthly' ? 'Mensual' : 'Semanal'}
                    </Text>
                  </View>
                  <Text
                    variant="label"
                    color={exceeded ? 'danger' : nearLimit ? 'warning' : 'ink'}
                    tabularNums
                  >
                    {pct}%
                  </Text>
                </View>

                <ProgressBar progress={ratio} color={barColor} />

                <View style={styles.rowBetween}>
                  <Text variant="caption" color="inkMuted" tabularNums>
                    Llevas {formatCOP(item.spent)} de {formatCOP(item.limit)}
                  </Text>
                  {exceeded || nearLimit ? (
                    <View style={[styles.row, { gap: 4 }]}>
                      <Warning
                        size={14}
                        color={exceeded ? colors.danger : colors.warning}
                      />
                      <Text
                        variant="micro"
                        color={exceeded ? 'danger' : 'warning'}
                      >
                        {exceeded ? 'Excedido' : 'Cerca del límite'}
                      </Text>
                    </View>
                  ) : null}
                </View>
              </Card>
            );
          })
        )}
      </ScrollView>

      <Sheet visible={open} onClose={() => setOpen(false)}>
        <ScrollView showsVerticalScrollIndicator={false}>
          <View style={{ gap: spacing.md }}>
            <Text variant="heading">Nuevo presupuesto</Text>

            <View style={{ gap: spacing.xs }}>
              <Text variant="label" color="inkMuted">
                Categoría
              </Text>
              <View style={[styles.chipsWrap, { gap: spacing.xs }]}>
                {categories.map((cat) => {
                  const selected = activeCategory?.id === cat.id;
                  const pair = resolveCategoryPair(cat.color, isDark);
                  return (
                    <Chip
                      key={cat.id}
                      label={cat.name}
                      selected={selected}
                      onPress={() => setSelectedCategoryId(cat.id)}
                      icon={
                        <CategoryIcon
                          name={cat.icon}
                          size={14}
                          color={selected ? colors.primary : pair.fg}
                        />
                      }
                    />
                  );
                })}
              </View>
            </View>

            <AmountField
              label="Tope máximo"
              value={limit}
              onChangeValue={setLimit}
            />

            <SegmentedControl<'weekly' | 'monthly'>
              options={[
                { value: 'weekly', label: 'Semanal' },
                { value: 'monthly', label: 'Mensual' },
              ]}
              value={period}
              onChange={setPeriod}
            />

            <Button
              label="Crear presupuesto"
              size="lg"
              variant="primary"
              disabled={!activeCategory || limit <= 0}
              onPress={handleCreate}
            />
          </View>
        </ScrollView>
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
});
