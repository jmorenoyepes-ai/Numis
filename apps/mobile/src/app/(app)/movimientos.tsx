import { formatCOP } from '@numis/shared';
import { router } from 'expo-router';
import { FunnelSimple, MagnifyingGlass, Receipt, X } from 'phosphor-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useQuickAddModal } from '@/features/transactions/QuickAddContext';
import {
  useCategories,
  useMovementActions,
  useMovements,
  usePockets,
} from '@/features/transactions/hooks';
import { es } from '@/i18n/es';
import { useTheme } from '@/theme';
import {
  Card,
  CategoryIcon,
  Chip,
  DateField,
  EmptyState,
  MovementRow,
  ScreenHeader,
  Skeleton,
  SwipeableRow,
  TerracotaBackdrop,
  Text,
  resolveCategoryPair,
  usePrivacy,
} from '@/ui';

type TypeFilter = 'all' | 'expense' | 'income' | 'transfer';
type DatePreset = 'all' | 'today' | 'week' | 'month' | 'custom';

function formatDayHeading(isoDay: string): string {
  const [y, m, d] = isoDay.split('-').map(Number);
  if (!y || !m || !d) return isoDay;
  const date = new Date(y, m - 1, d);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.round((today.getTime() - date.getTime()) / 86_400_000);
  if (diffDays === 0) return 'Hoy';
  if (diffDays === 1) return 'Ayer';
  const formatted = new Intl.DateTimeFormat('es-CO', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  })
    .format(date)
    .replaceAll('.', '');
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

function dateBoundsForPreset(
  preset: DatePreset,
  customDate: string | null,
): { from?: string; to?: string } {
  if (preset === 'all') return {};
  const now = new Date();
  if (preset === 'today') {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const end = new Date(start);
    end.setDate(end.getDate() + 1);
    return { from: start.toISOString(), to: end.toISOString() };
  }
  if (preset === 'week') {
    const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const start = new Date(end);
    start.setDate(start.getDate() - 7);
    return { from: start.toISOString(), to: end.toISOString() };
  }
  if (preset === 'month') {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    return { from: start.toISOString(), to: end.toISOString() };
  }
  if (preset === 'custom' && customDate) {
    const [y, m, d] = customDate.split('-').map(Number);
    if (y && m && d) {
      const start = new Date(y, m - 1, d);
      const end = new Date(y, m - 1, d + 1);
      return { from: start.toISOString(), to: end.toISOString() };
    }
  }
  return {};
}

export default function MovementsScreen() {
  const { colors, isDark, radii, spacing, typography } = useTheme();
  const insets = useSafeAreaInsets();
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [pocketFilter, setPocketFilter] = useState<string | undefined>(undefined);
  const [categoryFilter, setCategoryFilter] = useState<string | undefined>(undefined);
  const [datePreset, setDatePreset] = useState<DatePreset>('all');
  const [customDate, setCustomDate] = useState<string | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const dateBounds = useMemo(
    () => dateBoundsForPreset(datePreset, customDate),
    [datePreset, customDate],
  );

  const groups = useMovements({
    search: search.trim() || undefined,
    types: typeFilter === 'all' ? undefined : [typeFilter],
    pocketId: pocketFilter,
    categoryId: categoryFilter,
    from: dateBounds.from,
    to: dateBounds.to,
  });

  const { remove } = useMovementActions();
  const { showUndoToast, openQuickAdd } = useQuickAddModal();
  const hidden = usePrivacy((s) => s.hidden);
  const { pockets = [] } = usePockets();
  const { categories: expenseCats = [] } = useCategories('expense');
  const { categories: incomeCats = [] } = useCategories('income');
  const allCategories = useMemo(
    () => [...expenseCats, ...incomeCats],
    [expenseCats, incomeCats],
  );
  const catById = useMemo(
    () => new Map(allCategories.map((c) => [c.id, c])),
    [allCategories],
  );

  const activeFiltersCount =
    (pocketFilter ? 1 : 0) +
    (categoryFilter ? 1 : 0) +
    (datePreset !== 'all' ? 1 : 0);

  const clearExtraFilters = () => {
    setPocketFilter(undefined);
    setCategoryFilter(undefined);
    setDatePreset('all');
    setCustomDate(null);
  };

  const handleDelete = (id: string) => {
    const { undo } = remove(id);
    showUndoToast(es.movements.deletedToast, undo);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      <TerracotaBackdrop />
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + spacing.lg,
          paddingBottom: insets.bottom + 110,
          paddingHorizontal: spacing.screen,
          gap: spacing.md,
        }}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          title={es.movements.title}
          action={
            <Pressable
              onPress={() => setFiltersOpen((prev) => !prev)}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Filtros"
              style={[
                styles.filterToggle,
                {
                  backgroundColor:
                    filtersOpen || activeFiltersCount > 0 ? colors.primarySoft : colors.surface,
                  borderColor:
                    filtersOpen || activeFiltersCount > 0 ? colors.primary : colors.border,
                  borderRadius: radii.chip,
                },
              ]}
            >
              <FunnelSimple
                size={16}
                color={filtersOpen || activeFiltersCount > 0 ? colors.primary : colors.ink}
              />
              <Text
                variant="caption"
                color={filtersOpen || activeFiltersCount > 0 ? 'primary' : 'ink'}
              >
                {activeFiltersCount > 0 ? `Filtros (${activeFiltersCount})` : 'Filtros'}
              </Text>
            </Pressable>
          }
        />

        {/* Search bar */}
        <View
          style={[
            styles.searchBox,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: radii.button,
              paddingHorizontal: spacing.md,
            },
          ]}
        >
          <MagnifyingGlass size={18} color={colors.inkMuted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder={es.movements.searchPlaceholder}
            placeholderTextColor={colors.inkMuted}
            style={[typography.body, { color: colors.ink, flex: 1, paddingVertical: 11 }]}
          />
          {search.length > 0 ? (
            <Pressable onPress={() => setSearch('')} hitSlop={8}>
              <X size={16} color={colors.inkMuted} />
            </Pressable>
          ) : null}
        </View>

        {/* Type filter chips */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={[styles.chipsRow, { gap: spacing.xs }]}>
            {(
              [
                ['all', es.movements.filterAll],
                ['expense', es.movements.filterExpense],
                ['income', es.movements.filterIncome],
                ['transfer', es.movements.filterTransfer],
              ] as const
            ).map(([key, label]) => (
              <Chip
                key={key}
                label={label}
                selected={typeFilter === key}
                onPress={() => setTypeFilter(key)}
              />
            ))}
          </View>
        </ScrollView>

        {/* Extended filters: pocket, category, date */}
        {filtersOpen ? (
          <Card style={{ gap: spacing.md }}>
            <View style={styles.filterHeaderRow}>
              <Text variant="label" color="inkMuted">
                Filtrar por detalle
              </Text>
              {activeFiltersCount > 0 ? (
                <Pressable onPress={clearExtraFilters} hitSlop={8}>
                  <Text variant="caption" color="primary">
                    Limpiar filtros
                  </Text>
                </Pressable>
              ) : null}
            </View>

            {/* Pocket filter */}
            {pockets.length > 0 ? (
              <View style={{ gap: spacing.xs }}>
                <Text variant="caption" color="inkMuted">
                  Bolsillo
                </Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <View style={[styles.chipsRow, { gap: spacing.xs }]}>
                    <Chip
                      label={es.movements.filterAll}
                      selected={pocketFilter === undefined}
                      onPress={() => setPocketFilter(undefined)}
                    />
                    {pockets.map((p) => (
                      <Chip
                        key={p.id}
                        label={p.name}
                        selected={pocketFilter === p.id}
                        onPress={() => setPocketFilter(pocketFilter === p.id ? undefined : p.id)}
                      />
                    ))}
                  </View>
                </ScrollView>
              </View>
            ) : null}

            {/* Category filter */}
            {allCategories.length > 0 ? (
              <View style={{ gap: spacing.xs }}>
                <Text variant="caption" color="inkMuted">
                  Categoría
                </Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <View style={[styles.chipsRow, { gap: spacing.xs }]}>
                    <Chip
                      label={es.movements.filterAll}
                      selected={categoryFilter === undefined}
                      onPress={() => setCategoryFilter(undefined)}
                    />
                    {allCategories.map((cat) => {
                      const selected = categoryFilter === cat.id;
                      const pair = resolveCategoryPair(cat.color, isDark);
                      return (
                        <Chip
                          key={cat.id}
                          label={cat.name}
                          selected={selected}
                          onPress={() => setCategoryFilter(selected ? undefined : cat.id)}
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
                </ScrollView>
              </View>
            ) : null}

            {/* Date filter */}
            <View style={{ gap: spacing.xs }}>
              <Text variant="caption" color="inkMuted">
                Fecha
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={[styles.chipsRow, { gap: spacing.xs }]}>
                  {(
                    [
                      ['all', 'Todas'],
                      ['today', 'Hoy'],
                      ['week', 'Últimos 7 días'],
                      ['month', 'Este mes'],
                      ['custom', 'Elegir día'],
                    ] as const
                  ).map(([preset, label]) => (
                    <Chip
                      key={preset}
                      label={label}
                      selected={datePreset === preset}
                      onPress={() => setDatePreset(preset)}
                    />
                  ))}
                </View>
              </ScrollView>
              {datePreset === 'custom' ? (
                <DateField
                  label="Día exacto"
                  value={customDate}
                  onChange={setCustomDate}
                  allowClear
                />
              ) : null}
            </View>
          </Card>
        ) : null}

        {groups === undefined ? (
          <Card style={{ gap: spacing.sm }}>
            <Skeleton height={48} />
            <Skeleton height={48} />
            <Skeleton height={48} />
          </Card>
        ) : groups.length === 0 ? (
          <EmptyState
            icon={<Receipt size={28} color={colors.inkMuted} />}
            title={es.movements.emptyTitle}
            description={es.movements.emptyBody}
            actionLabel={activeFiltersCount > 0 || search.trim() ? 'Limpiar filtros' : 'Registrar movimiento'}
            onAction={
              activeFiltersCount > 0 || search.trim()
                ? () => {
                    setSearch('');
                    setTypeFilter('all');
                    clearExtraFilters();
                  }
                : () => openQuickAdd()
            }
          />
        ) : (
          groups.map((group) => {
            const net = group.income - group.expense;
            return (
              <Card key={group.day} style={{ gap: spacing.sm }}>
                <View style={styles.dayHeader}>
                  <Text variant="label" color="inkMuted">
                    {formatDayHeading(group.day)}
                  </Text>
                  <Text
                    variant="caption"
                    color={net > 0 ? 'income' : 'inkMuted'}
                    tabularNums
                  >
                    {hidden
                      ? '••••'
                      : net === 0
                        ? formatCOP(0)
                        : formatCOP(Math.abs(net), net > 0 ? 'plus' : 'minus')}
                  </Text>
                </View>

                <View style={{ gap: spacing.xs }}>
                  {group.items.map((tx) => {
                    const cat = tx.category_id ? catById.get(tx.category_id) : undefined;
                    const title =
                      tx.type === 'transfer'
                        ? es.movements.transferLabel
                        : cat?.name ?? 'Movimiento';
                    return (
                      <SwipeableRow
                        key={tx.id}
                        onEdit={() => router.push(`/(app)/movimiento/${tx.id}` as never)}
                        onDelete={() => handleDelete(tx.id)}
                      >
                        <MovementRow
                          title={title}
                          subtitle={tx.note}
                          amount={tx.amount}
                          type={tx.type}
                          iconName={cat?.icon ?? 'DotsThreeCircle'}
                          colorValue={cat?.color}
                          pendingSync={tx.sync_status === 'pending'}
                          onPress={() => router.push(`/(app)/movimiento/${tx.id}` as never)}
                        />
                      </SwipeableRow>
                    );
                  })}
                </View>
              </Card>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  filterToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  filterHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    gap: 10,
  },
  chipsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dayHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 4,
  },
});
