import { formatCOP } from '@numis/shared';
import { router } from 'expo-router';
import { ArrowRight, ArrowsClockwise, ArrowsLeftRight, BugBeetle, Eye, EyeSlash, Fire, Plus, Target, Wallet } from 'phosphor-react-native';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSession } from '@/features/auth/useSession';
import { useLocalQuery } from '@/features/data/useLocalData';
import { useGoals } from '@/features/goals/hooks';
import { habitFor } from '@/features/habits/service';
import { useSmartHomePreview } from '@/features/smart/useSmartPreview';
import { useQuickAddModal } from '@/features/transactions/QuickAddContext';
import { useCategories, useHome } from '@/features/transactions/hooks';
import { useSync } from '@/sync/useSync';
import { es } from '@/i18n/es';
import { useTheme } from '@/theme';
import {
  AmountText,
  Button,
  Card,
  CategoryIcon,
  GlassSurface,
  Skeleton,
  TerracotaBackdrop,
  Text,
  resolveCategoryPair,
} from '@/ui';

function initialsOf(name: string | undefined) {
  if (!name) return 'NU';
  const parts = name.trim().split(/\s+/);
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

export default function HomeScreen() {
  const { colors, isDark, radii, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const profile = useSession((s) => s.profile);
  const home = useHome();
  const goalsOverview = useGoals();
  const habit = useLocalQuery((ctx) => habitFor(ctx, new Date()), []);
  const smart = useSmartHomePreview();
  const syncStatus = useSync((s) => s.status);
  const lastSyncAt = useSync((s) => s.lastSyncAt);
  const { categories: expenseCats = [] } = useCategories('expense');
  const { categories: incomeCats = [] } = useCategories('income');
  const { openQuickAdd } = useQuickAddModal();
  const [hidden, setHidden] = useState(false);

  const allCategories = [...expenseCats, ...incomeCats];
  const catById = new Map(allCategories.map((c) => [c.id, c]));
  const firstName = profile?.display_name?.split(' ')[0] ?? 'Numis';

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
        {/* Header: Greeting + Streak + Avatar (opens Ajustes) */}
        <View style={styles.headerRow}>
          <View style={{ gap: 2 }}>
            <View style={[styles.linkRow, { gap: 8 }]}>
              <Text variant="heading">{es.home.greeting(firstName)}</Text>
              {habit && habit.streak > 0 ? (
                <View style={[styles.streakPill, { backgroundColor: colors.primarySoft }]}>
                  <Fire size={13} weight="fill" color={colors.primary} />
                  <Text variant="micro" color="primary" tabularNums>
                    {habit.streak} {habit.streak === 1 ? 'día' : 'días'}
                  </Text>
                </View>
              ) : null}
            </View>
            <Text variant="caption" color="inkMuted">
              @{profile?.username ?? 'usuario'}
            </Text>
          </View>

          <Pressable
            onPress={() => router.push('/(app)/ajustes' as never)}
            accessibilityRole="button"
            accessibilityLabel={es.settings.title}
          >
            <GlassSurface borderRadius={22} style={styles.avatar}>
              <Text variant="label" color="primary">
                {initialsOf(profile?.display_name)}
              </Text>
            </GlassSurface>
          </Pressable>
        </View>

        {/* First-pull progress indicator (HU-20) */}
        {syncStatus === 'syncing' && !lastSyncAt ? (
          <Card style={{ paddingVertical: spacing.sm, paddingHorizontal: spacing.md }}>
            <View style={[styles.linkRow, { gap: spacing.xs }]}>
              <ArrowsClockwise size={16} color={colors.primary} />
              <Text variant="caption" color="primary">
                Bajando tus datos por primera vez…
              </Text>
            </View>
          </Card>
        ) : null}

        {/* Total balance card */}
        <Card style={{ gap: spacing.md }}>
          <View style={styles.rowBetween}>
            <Text variant="label" color="inkMuted">
              {es.home.totalBalance}
            </Text>
            <Pressable
              onPress={() => setHidden((v) => !v)}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={hidden ? es.home.showAmounts : es.home.hideAmounts}
            >
              {hidden ? (
                <EyeSlash size={18} color={colors.inkMuted} />
              ) : (
                <Eye size={18} color={colors.inkMuted} />
              )}
            </Pressable>
          </View>

          {home === undefined ? (
            <Skeleton width="65%" height={44} />
          ) : hidden ? (
            <Text variant="amountXl" tabularNums>
              $ ••••••
            </Text>
          ) : (
            <AmountText amount={home.total} type="neutral" variant="amountXl" />
          )}

          {/* Month summary pills */}
          <View style={[styles.monthRow, { gap: spacing.sm }]}>
            <View
              style={[
                styles.monthCell,
                { backgroundColor: colors.incomeSoft, borderRadius: radii.button },
              ]}
            >
              <Text variant="caption" color="income">
                {es.home.monthIn}
              </Text>
              {home === undefined ? (
                <Skeleton width={80} height={18} />
              ) : (
                <Text variant="label" color="income" tabularNums>
                  {hidden ? '••••' : formatCOP(home.month.income, 'plus')}
                </Text>
              )}
            </View>

            <View
              style={[
                styles.monthCell,
                { backgroundColor: colors.surface2, borderRadius: radii.button },
              ]}
            >
              <Text variant="caption" color="inkMuted">
                {es.home.monthOut}
              </Text>
              {home === undefined ? (
                <Skeleton width={80} height={18} />
              ) : (
                <Text variant="label" color="ink" tabularNums>
                  {hidden ? '••••' : formatCOP(home.month.expense, 'minus')}
                </Text>
              )}
            </View>
          </View>

          {/* Disponible hoy (Fase 5 preview) */}
          <Pressable
            onPress={() => router.push('/(app)/ajustes/presupuestos' as never)}
            style={[
              styles.availableBox,
              { backgroundColor: colors.surface2, borderRadius: radii.button },
            ]}
          >
            <View style={styles.rowBetween}>
              <Text variant="caption" color="inkMuted">
                Disponible hoy
              </Text>
              <Text variant="label" color="primary" tabularNums>
                {hidden ? '••••' : formatCOP(smart.availableToday)}
              </Text>
            </View>
            <Text variant="micro" color="inkMuted" tabularNums>
              Ya gastaste {hidden ? '••••' : formatCOP(smart.spentToday)} hoy
            </Text>
          </Pressable>
        </Card>

        {/* Pockets horizontal strip */}
        <Card style={{ gap: spacing.md }}>
          <View style={styles.rowBetween}>
            <Text variant="label" color="inkMuted">
              {es.home.pocketsTitle}
            </Text>
            <Pressable
              onPress={() => router.push('/(app)/ajustes/bolsillos')}
              style={[styles.linkRow, { gap: 4 }]}
            >
              <Text variant="caption" color="primary">
                {es.home.pocketsManage}
              </Text>
              <ArrowRight size={13} color={colors.primary} />
            </Pressable>
          </View>

          {home === undefined ? (
            <View style={[styles.monthRow, { gap: spacing.sm }]}>
              <Skeleton width="48%" height={58} />
              <Skeleton width="48%" height={58} />
            </View>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={[styles.pocketsRow, { gap: spacing.sm }]}>
                {home.pockets.map((p) => (
                  <Pressable
                    key={p.id}
                    onPress={() => router.push('/(app)/ajustes/bolsillos')}
                    style={[
                      styles.pocketChip,
                      {
                        backgroundColor: colors.surface2,
                        borderRadius: radii.button,
                      },
                    ]}
                  >
                    <View style={[styles.pocketHeader, { gap: 6 }]}>
                      <Wallet size={14} weight="duotone" color={colors.primary} />
                      <Text variant="caption" color="inkMuted">
                        {p.name}
                      </Text>
                    </View>
                    <Text variant="subtitle" tabularNums>
                      {hidden ? '••••' : formatCOP(p.balance)}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </ScrollView>
          )}
        </Card>

        {/* Goals summary (Fase 3) */}
        {goalsOverview && goalsOverview.goals.length > 0 ? (
          <Card style={{ gap: spacing.sm }}>
            <View style={styles.rowBetween}>
              <Text variant="label" color="inkMuted">
                Metas
              </Text>
              <Pressable
                onPress={() => router.push('/(app)/metas' as never)}
                style={[styles.linkRow, { gap: 4 }]}
              >
                <Text variant="caption" color="primary">
                  Ver todas
                </Text>
                <ArrowRight size={13} color={colors.primary} />
              </Pressable>
            </View>
            {goalsOverview.goals.slice(0, 2).map((goal) => {
              const pct = Math.min(100, Math.round(goal.progress * 100));
              return (
                <Pressable
                  key={goal.id}
                  onPress={() => router.push(`/(app)/meta/${goal.id}` as never)}
                  style={[styles.linkRow, { justifyContent: 'space-between', paddingVertical: 4 }]}
                >
                  <View style={[styles.linkRow, { gap: 8, flex: 1 }]}>
                    <Target size={16} weight="duotone" color={colors.primary} />
                    <Text variant="label" numberOfLines={1}>
                      {goal.name}
                    </Text>
                  </View>
                  <Text variant="caption" color="inkMuted" tabularNums>
                    {hidden ? '••%' : `${pct}%`}
                  </Text>
                </Pressable>
              );
            })}
          </Card>
        ) : null}

        {/* Hormiga card (Fase 5 preview) */}
        <Card style={{ gap: 4 }}>
          <View style={[styles.linkRow, { gap: 8 }]}>
            <BugBeetle size={18} weight="duotone" color={colors.warning} />
            <Text variant="label">Gastos hormiga esta semana</Text>
          </View>
          <Text variant="caption" color="inkMuted" tabularNums>
            {hidden ? '••••' : formatCOP(smart.hormigaWeek)} ({smart.hormigaCount} gastos). Al año
            serían ~{hidden ? '••••' : formatCOP(smart.hormigaYearly)}.
          </Text>
        </Card>

        {/* Recent movements */}
        <Card style={{ gap: spacing.md }}>
          <View style={styles.rowBetween}>
            <Text variant="label" color="inkMuted">
              {es.home.recentTitle}
            </Text>
            <Pressable
              onPress={() => router.push('/(app)/movimientos')}
              style={[styles.linkRow, { gap: 4 }]}
            >
              <Text variant="caption" color="primary">
                {es.home.seeAll}
              </Text>
              <ArrowRight size={13} color={colors.primary} />
            </Pressable>
          </View>

          {home === undefined ? (
            <View style={{ gap: spacing.sm }}>
              <Skeleton height={44} />
              <Skeleton height={44} />
              <Skeleton height={44} />
            </View>
          ) : home.recent.length === 0 ? (
            <View style={[styles.emptyBox, { gap: spacing.sm }]}>
              <Text variant="subtitle">{es.home.emptyTitle}</Text>
              <Text variant="body" color="inkMuted" style={styles.centered}>
                {es.home.emptyBody}
              </Text>
              <Button
                label={es.quickAdd.saveExpense}
                variant="secondary"
                onPress={() => openQuickAdd('expense')}
                icon={<Plus size={18} color={colors.ink} />}
              />
            </View>
          ) : (
            <View style={{ gap: spacing.sm }}>
              {home.recent.map((tx) => {
                const cat = tx.category_id ? catById.get(tx.category_id) : undefined;
                const pair = cat ? resolveCategoryPair(cat.color, isDark) : null;
                return (
                  <Pressable
                    key={tx.id}
                    onPress={() => router.push(`/(app)/movimiento/${tx.id}` as never)}
                    style={styles.txRow}
                  >
                    <View style={[styles.txLeft, { gap: spacing.sm }]}>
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
                        <Text variant="label" numberOfLines={1}>
                          {tx.type === 'transfer'
                            ? es.movements.transferLabel
                            : cat?.name ?? 'Movimiento'}
                        </Text>
                        {tx.note ? (
                          <Text variant="caption" color="inkMuted" numberOfLines={1}>
                            {tx.note}
                          </Text>
                        ) : null}
                      </View>
                    </View>

                    {hidden ? (
                      <Text variant="label" tabularNums>
                        ••••
                      </Text>
                    ) : (
                      <AmountText
                        amount={tx.amount}
                        type={
                          tx.type === 'income' || tx.type === 'expense' ? tx.type : 'neutral'
                        }
                        variant="label"
                      />
                    )}
                  </Pressable>
                );
              })}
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
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  streakPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  avatar: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  monthRow: {
    flexDirection: 'row',
  },
  monthCell: {
    flex: 1,
    padding: 12,
    gap: 2,
  },
  availableBox: {
    padding: 12,
    gap: 2,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  pocketsRow: {
    flexDirection: 'row',
  },
  pocketChip: {
    minWidth: 132,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 4,
  },
  pocketHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  centered: {
    textAlign: 'center',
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
    marginRight: 12,
  },
  txText: {
    flex: 1,
  },
  iconBadge: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
