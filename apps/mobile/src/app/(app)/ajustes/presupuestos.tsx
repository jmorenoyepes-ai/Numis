import { formatCOP, type BudgetPeriod } from '@numis/shared';
import { router } from 'expo-router';
import { ChartPieSlice, Plus, Trash, Warning } from 'phosphor-react-native';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useBudgetActions, useBudgets, useSmartPrefs } from '@/features/smart/hooks';
import { useCategories } from '@/features/transactions/hooks';
import { useTheme } from '@/theme';
import {
  AmountField,
  Button,
  Card,
  CategoryIcon,
  Chip,
  ConfirmSheet,
  EmptyState,
  ProgressBar,
  ScreenHeader,
  SegmentedControl,
  Sheet,
  Skeleton,
  TerracotaBackdrop,
  Text,
  friendlyErrorMessage,
  resolveCategoryPair,
  usePrivacy,
} from '@/ui';

export default function BudgetsScreen() {
  const { colors, isDark, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const budgets = useBudgets();
  const { set, remove } = useBudgetActions();
  const { categories = [] } = useCategories('expense');
  const { antThreshold, setAntThreshold } = useSmartPrefs();
  const hidden = usePrivacy((s) => s.hidden);

  const [open, setOpen] = useState(false);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [limit, setLimit] = useState(0);
  const [period, setPeriod] = useState<BudgetPeriod>('monthly');
  const [error, setError] = useState<string | null>(null);
  const [deleteCategoryId, setDeleteCategoryId] = useState<string | null>(null);
  // Category of the budget being edited; null while creating a new one.
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);

  const openNew = () => {
    setEditingCategoryId(null);
    setSelectedCategoryId(null);
    setLimit(0);
    setPeriod('monthly');
    setError(null);
    setOpen(true);
  };

  const openEdit = (categoryId: string, amount: number, budgetPeriod: BudgetPeriod) => {
    setEditingCategoryId(categoryId);
    setSelectedCategoryId(categoryId);
    setLimit(amount);
    setPeriod(budgetPeriod);
    setError(null);
    setOpen(true);
  };

  const activeCategory =
    categories.find((c) => c.id === selectedCategoryId) ?? categories[0] ?? null;

  const handleCreate = () => {
    if (!activeCategory || limit <= 0) return;
    try {
      set(activeCategory.id, period, limit);
      setSelectedCategoryId(null);
      setLimit(0);
      setError(null);
      setOpen(false);
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'No se pudo guardar el presupuesto';
      setError(friendlyErrorMessage(msg) ?? msg);
    }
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
              onPress={openNew}
              icon={<Plus size={16} color={colors.onPrimary} />}
            />
          }
        />

        <Card style={{ gap: spacing.xs }}>
          <AmountField
            label="Un gasto hormiga es menor a…"
            value={antThreshold ?? 15000}
            onChangeValue={(val) => {
              if (val > 0) setAntThreshold(val);
            }}
          />
          <Text variant="caption" color="inkMuted">
            Los gastos por debajo de este valor se cuentan en tu resumen hormiga semanal.
          </Text>
        </Card>

        {budgets === undefined ? (
          <Card style={{ gap: spacing.sm }}>
            <Skeleton height={68} />
            <Skeleton height={68} />
          </Card>
        ) : budgets.length === 0 ? (
          <EmptyState
            icon={<ChartPieSlice size={28} color={colors.primary} />}
            title="Sin presupuestos aún"
            description="Pon un tope semanal o mensual por categoría y te avisamos cuando llegues al 80 %."
            actionLabel="Crear presupuesto"
            onAction={openNew}
          />
        ) : (
          budgets.map((item) => {
            const exceeded = item.level === 'over';
            const nearLimit = item.level === 'warning';
            const barColor = exceeded ? colors.danger : nearLimit ? colors.warning : colors.primary;
            const pair = resolveCategoryPair(item.category.color, isDark);

            return (
              <Pressable
                key={item.budget.id}
                onPress={() => openEdit(item.category.id, item.budget.amount, item.budget.period)}
                accessibilityRole="button"
                accessibilityLabel={`Editar presupuesto de ${item.category.name}`}
              >
                <Card style={{ gap: spacing.sm }}>
                  <View style={styles.rowBetween}>
                    <View style={[styles.row, { gap: spacing.sm, flex: 1 }]}>
                      <View style={[styles.iconBadge, { backgroundColor: pair.soft }]}>
                        <CategoryIcon name={item.category.icon} size={18} color={pair.fg} />
                      </View>
                      <View style={styles.flexOne}>
                        <Text variant="heading" numberOfLines={1}>
                          {item.category.name}
                        </Text>
                        <Text variant="caption" color="inkMuted">
                          {item.budget.period === 'monthly' ? 'Mensual' : 'Semanal'}
                        </Text>
                      </View>
                    </View>

                    <View style={[styles.row, { gap: spacing.sm }]}>
                      <Text
                        variant="label"
                        color={exceeded ? 'danger' : nearLimit ? 'warning' : 'ink'}
                        tabularNums
                      >
                        {item.percent}%
                      </Text>
                      <Pressable
                        onPress={() => setDeleteCategoryId(item.category.id)}
                        hitSlop={8}
                        accessibilityRole="button"
                        accessibilityLabel={`Eliminar presupuesto de ${item.category.name}`}
                      >
                        <Trash size={16} color={colors.inkMuted} />
                      </Pressable>
                    </View>
                  </View>

                  <ProgressBar progress={hidden ? 0 : item.percent / 100} color={barColor} />

                  <View style={styles.rowBetween}>
                    <Text variant="caption" color="inkMuted" tabularNums>
                      {hidden
                        ? 'Llevas •••• de ••••'
                        : `Llevas ${formatCOP(item.spent)} de ${formatCOP(item.budget.amount)}`}
                    </Text>
                    {exceeded || nearLimit ? (
                      <View style={[styles.row, { gap: 4 }]}>
                        <Warning size={14} color={exceeded ? colors.danger : colors.warning} />
                        <Text variant="micro" color={exceeded ? 'danger' : 'warning'}>
                          {exceeded ? 'Excedido' : 'Cerca del límite'}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                </Card>
              </Pressable>
            );
          })
        )}
      </ScrollView>

      <Sheet visible={open} onClose={() => setOpen(false)}>
        <ScrollView showsVerticalScrollIndicator={false}>
          <View style={{ gap: spacing.md }}>
            <Text variant="heading">
              {editingCategoryId ? 'Editar presupuesto' : 'Nuevo presupuesto'}
            </Text>

            <View style={{ gap: spacing.xs }}>
              <Text variant="label" color="inkMuted">
                Categoría
              </Text>
              <View style={[styles.chipsWrap, { gap: spacing.xs }]}>
                {/* Editing keeps the category: the budget belongs to it. */}
                {categories
                  .filter((cat) => !editingCategoryId || cat.id === editingCategoryId)
                  .map((cat) => {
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
              error={error ?? undefined}
            />

            <SegmentedControl<BudgetPeriod>
              options={[
                { value: 'weekly', label: 'Semanal' },
                { value: 'monthly', label: 'Mensual' },
              ]}
              value={period}
              onChange={setPeriod}
            />

            <Button
              label={editingCategoryId ? 'Guardar cambios' : 'Crear presupuesto'}
              size="lg"
              variant="primary"
              disabled={!activeCategory || limit <= 0}
              onPress={handleCreate}
            />
          </View>
        </ScrollView>
      </Sheet>

      <ConfirmSheet
        visible={deleteCategoryId !== null}
        title="¿Eliminar presupuesto?"
        description="Dejarás de recibir avisos de tope para esta categoría."
        confirmLabel="Eliminar"
        destructive
        onConfirm={() => {
          if (deleteCategoryId) remove(deleteCategoryId);
          setDeleteCategoryId(null);
        }}
        onCancel={() => setDeleteCategoryId(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  flexOne: {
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
  iconBadge: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
});
