import { formatCOP } from '@numis/shared';
import { router } from 'expo-router';
import { ArrowsLeftRight, MagnifyingGlass, Trash } from 'phosphor-react-native';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useQuickAddModal } from '@/features/transactions/QuickAddContext';
import { useCategories, useMovementActions, useMovements } from '@/features/transactions/hooks';
import { es } from '@/i18n/es';
import { useTheme } from '@/theme';
import {
  AmountText,
  Card,
  CategoryIcon,
  Chip,
  Skeleton,
  TerracotaBackdrop,
  Text,
  resolveCategoryPair,
} from '@/ui';

type TypeFilter = 'all' | 'expense' | 'income' | 'transfer';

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

export default function MovementsScreen() {
  const { colors, isDark, radii, spacing, typography } = useTheme();
  const insets = useSafeAreaInsets();
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');

  const groups = useMovements({
    search: search.trim() || undefined,
    types: typeFilter === 'all' ? undefined : [typeFilter],
  });
  const { remove } = useMovementActions();
  const { showUndoToast } = useQuickAddModal();
  const { categories: expenseCats = [] } = useCategories('expense');
  const { categories: incomeCats = [] } = useCategories('income');
  const catById = new Map([...expenseCats, ...incomeCats].map((c) => [c.id, c]));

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
        <Text variant="title">{es.movements.title}</Text>

        {/* Search bar */}
        <View
          style={[
            styles.searchBox,
            {
              backgroundColor: colors.glassSurface,
              borderColor: colors.glassBorder,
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

        {groups === undefined ? (
          <Card style={{ gap: spacing.sm }}>
            <Skeleton height={48} />
            <Skeleton height={48} />
            <Skeleton height={48} />
          </Card>
        ) : groups.length === 0 ? (
          <Card style={{ gap: spacing.xs, alignItems: 'center', paddingVertical: spacing.xl }}>
            <Text variant="subtitle">{es.movements.emptyTitle}</Text>
            <Text variant="body" color="inkMuted" style={styles.centered}>
              {es.movements.emptyBody}
            </Text>
          </Card>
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
                    {net === 0
                      ? formatCOP(0)
                      : formatCOP(Math.abs(net), net > 0 ? 'plus' : 'minus')}
                  </Text>
                </View>

                {group.items.map((tx) => {
                  const cat = tx.category_id ? catById.get(tx.category_id) : undefined;
                  const pair = cat ? resolveCategoryPair(cat.color, isDark) : null;
                  const pending = tx.sync_status === 'pending';
                  return (
                    <View key={tx.id} style={styles.txRow}>
                      <Pressable
                        onPress={() => router.push(`/(app)/movimiento/${tx.id}` as never)}
                        style={[styles.txLeft, { gap: spacing.sm }]}
                      >
                        <View
                          style={[
                            styles.iconBadge,
                            { backgroundColor: pair ? pair.soft : colors.surface2 },
                          ]}
                        >
                          {tx.type === 'transfer' ? (
                            <ArrowsLeftRight size={18} weight="duotone" color={colors.primary} />
                          ) : (
                            <CategoryIcon
                              name={cat?.icon ?? 'DotsThreeCircle'}
                              size={18}
                              color={pair ? pair.fg : colors.primary}
                            />
                          )}
                        </View>
                        <View style={styles.txText}>
                          <View style={[styles.titleRow, { gap: 6 }]}>
                            <Text variant="label" numberOfLines={1}>
                              {tx.type === 'transfer'
                                ? es.movements.transferLabel
                                : cat?.name ?? 'Movimiento'}
                            </Text>
                            {pending ? (
                              <View
                                accessibilityLabel={es.movements.pendingSync}
                                style={[styles.pendingDot, { backgroundColor: colors.inkMuted }]}
                              />
                            ) : null}
                          </View>
                          {tx.note ? (
                            <Text variant="caption" color="inkMuted" numberOfLines={1}>
                              {tx.note}
                            </Text>
                          ) : null}
                        </View>
                      </Pressable>

                      <View style={[styles.txRight, { gap: spacing.sm }]}>
                        <AmountText
                          amount={tx.amount}
                          type={
                            tx.type === 'income' || tx.type === 'expense' ? tx.type : 'neutral'
                          }
                          variant="label"
                        />
                        <Pressable
                          onPress={() => handleDelete(tx.id)}
                          hitSlop={8}
                          accessibilityRole="button"
                          accessibilityLabel={es.movementEdit.deleteBtn}
                        >
                          <Trash size={16} color={colors.inkMuted} />
                        </Pressable>
                      </View>
                    </View>
                  );
                })}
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
  centered: {
    textAlign: 'center',
  },
  dayHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 4,
  },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  txLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 8,
  },
  txText: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  pendingDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  txRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBadge: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
