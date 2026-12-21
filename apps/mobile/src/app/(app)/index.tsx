import { formatCOP } from '@numis/shared';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import {
  ArrowRight,
  ArrowsClockwise,
  BugBeetle,
  ChatCircleDots,
  Eye,
  EyeSlash,
  Fire,
  Receipt,
  Target,
  Wallet,
} from 'phosphor-react-native';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSession } from '@/features/auth/useSession';
import { useProfilePhoto } from '@/features/profile/useProfilePhoto';
import { useLocalQuery } from '@/features/data/useLocalData';
import { useGoals } from '@/features/goals/hooks';
import { habitFor } from '@/features/habits/service';
import { useAntExpenses, useAvailableToday } from '@/features/smart/hooks';
import { useQuickAddModal } from '@/features/transactions/QuickAddContext';
import { useCategories, useHome } from '@/features/transactions/hooks';
import { es } from '@/i18n/es';
import { useSync } from '@/sync/useSync';
import { useTheme } from '@/theme';
import {
  AmountText,
  Card,
  EmptyState,
  GlassSurface,
  MovementRow,
  ProgressBar,
  ProgressRing,
  Skeleton,
  TerracotaBackdrop,
  Text,
  usePrivacy,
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
  const { colors, radii, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const profile = useSession((s) => s.profile);
  const { uri: photoUri } = useProfilePhoto();
  const home = useHome();
  const goalsOverview = useGoals();
  const habit = useLocalQuery((ctx) => habitFor(ctx, new Date()), []);
  const available = useAvailableToday();
  const ant = useAntExpenses();
  const syncStatus = useSync((s) => s.status);
  const lastSyncAt = useSync((s) => s.lastSyncAt);
  const { categories: expenseCats = [] } = useCategories('expense');
  const { categories: incomeCats = [] } = useCategories('income');
  const { openQuickAdd } = useQuickAddModal();
  const hidden = usePrivacy((s) => s.hidden);
  const toggleHidden = usePrivacy((s) => s.toggle);

  const catById = new Map([...expenseCats, ...incomeCats].map((c) => [c.id, c]));
  const firstName = profile?.display_name?.split(' ')[0] ?? 'Numis';

  const availableAmount = available?.available ?? 0;
  const spentTodayAmount = available?.spentToday ?? 0;
  const overspentAmount = available?.overspent ?? 0;
  // Goals and recurring payments need more than there is this month (RF-SMART-03).
  const shortfallAmount = available?.shortfall ?? 0;
  // The ring is what is left of today's allowance.
  const dailyBudget = available?.dailyAllowance ?? 0;
  const availableRatio = dailyBudget > 0 ? Math.max(0, availableAmount) / dailyBudget : 0;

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
        {/* Header: Greeting + Streak + Avatar */}
        <View style={styles.headerRow}>
          <View style={{ gap: 2, flex: 1, paddingRight: spacing.sm }}>
            <View style={[styles.linkRow, { gap: 8 }]}>
              <Text variant="heading" numberOfLines={1} style={{ flexShrink: 1 }}>
                {es.home.greeting(firstName)}
              </Text>
              {habit && habit.streak > 0 ? (
                <View style={[styles.streakPill, { backgroundColor: colors.primarySoft }]}>
                  <Fire size={13} weight="fill" color={colors.primary} />
                  <Text variant="micro" color="primary" tabularNums>
                    {habit.streak} {habit.streak === 1 ? 'día' : 'días'}
                  </Text>
                </View>
              ) : null}
            </View>
            <Text variant="caption" color="inkMuted" numberOfLines={1}>
              @{profile?.username ?? 'usuario'}
            </Text>
          </View>

          <View style={styles.headerActions}>
            {/* Pregúntale a Numis (HU-90): free, offline assistant. */}
            <Pressable
              onPress={() => router.push('/(app)/asistente' as never)}
              accessibilityRole="button"
              accessibilityLabel="Pregúntale a Numis"
            >
              <GlassSurface borderRadius={22} interactive style={styles.avatar}>
                <ChatCircleDots size={20} weight="duotone" color={colors.primary} />
              </GlassSurface>
            </Pressable>
            <Pressable
              onPress={() => router.push('/(app)/ajustes' as never)}
              accessibilityRole="button"
              accessibilityLabel={es.settings.title}
            >
              <GlassSurface borderRadius={22} interactive style={styles.avatar}>
                {photoUri ? (
                  <Image
                    source={{ uri: photoUri }}
                    style={{ width: 42, height: 42, borderRadius: 21 }}
                    contentFit="cover"
                  />
                ) : (
                  <Text variant="label" color="primary">
                    {initialsOf(profile?.display_name)}
                  </Text>
                )}
              </GlassSurface>
            </Pressable>
          </View>
        </View>

        {/* First-pull progress */}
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

        {/* Protagonist: Disponible hoy con ProgressRing + Saldo secundario */}
        <Card style={{ gap: spacing.md }}>
          <View style={styles.rowBetween}>
            <Text variant="label" color="inkMuted">
              Disponible hoy
            </Text>
            <Pressable
              onPress={toggleHidden}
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

          <Pressable
            onPress={() => router.push('/(app)/ajustes/presupuestos' as never)}
            style={[styles.heroRingRow, { gap: spacing.md }]}
          >
            <ProgressRing progress={hidden ? 0 : availableRatio} size={96} strokeWidth={9}>
              <Text variant="caption" color="primary" tabularNums>
                {hidden ? '••%' : `${Math.round(availableRatio * 100)}%`}
              </Text>
            </ProgressRing>

            <View style={styles.flexOne}>
              {available === undefined ? (
                <Skeleton width={140} height={28} />
              ) : shortfallAmount > 0 ? (
                <>
                  <Text variant="caption" color="warning">
                    Tus metas y pagos del mes piden
                  </Text>
                  <Text
                    variant="title"
                    tabularNums
                    color="warning"
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.5}
                  >
                    {hidden ? '$ ••••••' : formatCOP(shortfallAmount)}
                  </Text>
                  <Text variant="caption" color="inkMuted">
                    más de lo que tienes
                  </Text>
                </>
              ) : overspentAmount > 0 ? (
                <>
                  <Text variant="caption" color="danger">
                    Hoy ya te pasaste
                  </Text>
                  <Text
                    variant="title"
                    tabularNums
                    color="danger"
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.5}
                  >
                    {hidden ? '$ ••••••' : formatCOP(overspentAmount)}
                  </Text>
                </>
              ) : (
                <Text
                  variant="title"
                  tabularNums
                  color="ink"
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.5}
                >
                  {hidden ? '$ ••••••' : formatCOP(availableAmount)}
                </Text>
              )}
              <Text variant="caption" color="inkMuted" tabularNums>
                Ya gastaste {hidden ? '••••' : formatCOP(spentTodayAmount)} hoy
              </Text>
            </View>
          </Pressable>

          {/* Secondary total balance & month summary */}
          <View style={[styles.secondaryBalance, { borderTopColor: colors.border }]}>
            <View style={styles.rowBetween}>
              <Text variant="caption" color="inkMuted">
                {es.home.totalBalance}
              </Text>
              {home === undefined ? (
                <Skeleton width={96} height={18} />
              ) : hidden ? (
                <Text variant="subtitle" tabularNums>
                  $ ••••••
                </Text>
              ) : (
                <AmountText amount={home.total} type="neutral" variant="subtitle" />
              )}
            </View>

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
          </View>
        </Card>

        {/* Wallet-style Pockets strip */}
        <Card style={{ gap: spacing.md }}>
          <View style={styles.rowBetween}>
            <Text variant="label" color="inkMuted">
              {es.home.pocketsTitle}
            </Text>
            <Pressable
              onPress={() => router.push('/(app)/ajustes/bolsillos' as never)}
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
              <Skeleton width="48%" height={64} />
              <Skeleton width="48%" height={64} />
            </View>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={[styles.pocketsRow, { gap: spacing.sm }]}>
                {home.pockets.map((p) => (
                  <Pressable
                    key={p.id}
                    onPress={() => router.push('/(app)/ajustes/bolsillos' as never)}
                    style={[
                      styles.pocketWallet,
                      {
                        backgroundColor: colors.surface2,
                        borderColor: colors.border,
                        borderRadius: radii.button,
                      },
                    ]}
                  >
                    <View style={[styles.pocketHeader, { gap: 6 }]}>
                      <Wallet size={14} weight="duotone" color={colors.primary} />
                      <Text
                        variant="caption"
                        color="inkMuted"
                        numberOfLines={1}
                        style={styles.flexShrink}
                      >
                        {p.name}
                      </Text>
                    </View>
                    <Text
                      variant="subtitle"
                      tabularNums
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.5}
                    >
                      {hidden ? '••••' : formatCOP(p.balance)}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </ScrollView>
          )}
        </Card>

        {/* Goals with ProgressBar */}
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
                  style={{ gap: 6, paddingVertical: 4 }}
                >
                  <View style={styles.rowBetween}>
                    <View style={[styles.linkRow, { gap: 8, flex: 1 }]}>
                      <Target size={16} weight="duotone" color={colors.primary} />
                      <Text variant="label" numberOfLines={1}>
                        {goal.name}
                      </Text>
                    </View>
                    <Text variant="caption" color="inkMuted" tabularNums>
                      {hidden ? '••%' : `${pct}%`}
                    </Text>
                  </View>
                  <ProgressBar
                    progress={hidden ? 0 : goal.progress}
                    color={goal.status === 'completed' ? colors.income : colors.primary}
                    height={6}
                  />
                </Pressable>
              );
            })}
          </Card>
        ) : null}

        {/* Hormiga hidden when zero */}
        {ant && ant.count > 0 ? (
          <Card style={{ gap: 4 }}>
            <View style={[styles.linkRow, { gap: 8 }]}>
              <BugBeetle size={18} weight="duotone" color={colors.warning} />
              <Text variant="label">Gastos hormiga esta semana</Text>
            </View>
            <Text variant="caption" color="inkMuted" tabularNums>
              {hidden ? '••••' : formatCOP(ant.total)} ({ant.count} gastos). Al año serían ~
              {hidden ? '••••' : formatCOP(ant.yearly)}.
            </Text>
          </Card>
        ) : null}

        {/* Recent movements */}
        <Card style={{ gap: spacing.md }}>
          <View style={styles.rowBetween}>
            <Text variant="label" color="inkMuted">
              {es.home.recentTitle}
            </Text>
            <Pressable
              onPress={() => router.push('/(app)/movimientos' as never)}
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
            <EmptyState
              icon={<Receipt size={28} weight="duotone" color={colors.primary} />}
              title={es.home.emptyTitle}
              description={es.home.emptyBody}
              actionLabel={es.quickAdd.saveExpense}
              onAction={() => openQuickAdd('expense')}
            />
          ) : (
            <View style={{ gap: spacing.xs }}>
              {home.recent.map((tx) => {
                const cat = tx.category_id ? catById.get(tx.category_id) : undefined;
                return (
                  <MovementRow
                    key={tx.id}
                    title={
                      tx.type === 'transfer'
                        ? es.movements.transferLabel
                        : (cat?.name ?? 'Movimiento')
                    }
                    subtitle={tx.note}
                    amount={tx.amount}
                    type={tx.type}
                    iconName={cat?.icon}
                    colorValue={cat?.color}
                    hiddenAmount={hidden}
                    onPress={() => router.push(`/(app)/movimiento/${tx.id}` as never)}
                  />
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
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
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
  heroRingRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  flexOne: {
    flex: 1,
    gap: 2,
  },
  secondaryBalance: {
    borderTopWidth: 1,
    paddingTop: 12,
    gap: 10,
  },
  monthRow: {
    flexDirection: 'row',
  },
  monthCell: {
    flex: 1,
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
  pocketWallet: {
    minWidth: 140,
    maxWidth: 200,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    gap: 6,
  },
  pocketHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  flexShrink: { flexShrink: 1 },
});
