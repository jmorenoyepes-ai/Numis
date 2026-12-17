import { formatCOP, type GoalStatus } from '@numis/shared';
import { router } from 'expo-router';
import { Plus, Target } from 'phosphor-react-native';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useGoalActions, useGoals } from '@/features/goals/hooks';
import { es } from '@/i18n/es';
import { categoryColors, useTheme } from '@/theme';
import {
  AmountField,
  Button,
  Card,
  CategoryIcon,
  DateField,
  EmptyState,
  ProgressBar,
  ScreenHeader,
  Sheet,
  Skeleton,
  TerracotaBackdrop,
  Text,
  TextField,
  friendlyErrorMessage,
  resolveCategoryPair,
  usePrivacy,
} from '@/ui';

const GOAL_ICONS = ['Target', 'Airplane', 'House', 'GraduationCap', 'Car', 'PiggyBank'] as const;

const STATUS_LABELS: Record<
  GoalStatus,
  { text: string; color: 'income' | 'warning' | 'primary' | 'inkMuted' }
> = {
  active: { text: 'Activa', color: 'primary' },
  expired: { text: 'Vencida', color: 'warning' },
  completed: { text: 'Cumplida', color: 'income' },
  archived: { text: 'Archivada', color: 'inkMuted' },
};

export default function GoalsScreen() {
  const { colors, isDark, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const overview = useGoals();
  const hidden = usePrivacy((s) => s.hidden);
  const { create } = useGoalActions();

  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState('');
  const [targetAmount, setTargetAmount] = useState(0);
  const [deadline, setDeadline] = useState<string | null>(null);
  const [selectedIcon, setSelectedIcon] = useState<string>('Target');
  const [selectedColor, setSelectedColor] = useState<string>(categoryColors[0].light.fg);
  const [error, setError] = useState<string | null>(null);

  const handleCreate = () => {
    if (!name.trim() || targetAmount <= 0) return;
    try {
      create({
        name: name.trim(),
        target_amount: targetAmount,
        icon: selectedIcon,
        color: selectedColor,
        deadline: deadline ?? null,
      });
      setName('');
      setTargetAmount(0);
      setDeadline(null);
      setSelectedIcon('Target');
      setSelectedColor(categoryColors[0].light.fg);
      setError(null);
      setCreateOpen(false);
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Revisa los datos de la meta';
      setError(friendlyErrorMessage(msg) ?? msg);
    }
  };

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
        <ScreenHeader
          title={es.goals.title}
          action={
            <Button
              label="Nueva meta"
              size="sm"
              variant="primary"
              onPress={() => setCreateOpen(true)}
              icon={<Plus size={16} color={colors.onPrimary} />}
            />
          }
        />

        {overview ? (
          <Text variant="caption" color="inkMuted" tabularNums>
            Total ahorrado: {hidden ? '••••••' : formatCOP(overview.totalSaved)}
          </Text>
        ) : null}

        {overview === undefined ? (
          <Card style={{ gap: spacing.sm }}>
            <Skeleton height={80} />
            <Skeleton height={80} />
          </Card>
        ) : overview.goals.length === 0 ? (
          <EmptyState
            icon={<Target size={32} weight="duotone" color={colors.primary} />}
            title="Todavía no tienes metas"
            description="Crea tu primera meta y te calculamos cuánto ahorrar al día, a la semana o al mes."
            actionLabel="Crear meta"
            onAction={() => setCreateOpen(true)}
          />
        ) : (
          overview.goals.map((goal) => {
            const badge = STATUS_LABELS[goal.status];
            const pct = Math.min(100, Math.round(goal.progress * 100));
            const pair = resolveCategoryPair(goal.color, isDark);
            const barColor =
              goal.status === 'completed'
                ? colors.income
                : goal.status === 'expired'
                  ? colors.warning
                  : colors.primary;
            return (
              <Pressable
                key={goal.id}
                onPress={() => router.push(`/(app)/meta/${goal.id}` as never)}
              >
                <Card style={{ gap: spacing.sm }}>
                  <View style={styles.rowBetween}>
                    <View style={[styles.rowLeft, { gap: spacing.sm, flex: 1 }]}>
                      <View style={[styles.iconBadge, { backgroundColor: pair.soft }]}>
                        <CategoryIcon name={goal.icon} size={18} color={pair.fg} />
                      </View>
                      <Text variant="heading" numberOfLines={1} style={styles.flexOne}>
                        {goal.name}
                      </Text>
                    </View>
                    <View style={[styles.statusPill, { backgroundColor: colors.surface2 }]}>
                      <Text variant="micro" color={badge.color}>
                        {badge.text}
                      </Text>
                    </View>
                  </View>

                  <ProgressBar progress={goal.progress} color={barColor} />

                  <View style={styles.rowBetween}>
                    <Text variant="label" tabularNums>
                      {hidden
                        ? '•••• de ••••'
                        : `${formatCOP(goal.saved)} de ${formatCOP(goal.target_amount)}`}
                    </Text>
                    <Text variant="caption" color="inkMuted" tabularNums>
                      {hidden ? '••%' : `${pct}%`}
                    </Text>
                  </View>

                  {goal.deadline ? (
                    <Text variant="caption" color="inkMuted">
                      Fecha objetivo: {goal.deadline}
                    </Text>
                  ) : null}
                </Card>
              </Pressable>
            );
          })
        )}
      </ScrollView>

      <Sheet visible={createOpen} onClose={() => setCreateOpen(false)}>
        <ScrollView showsVerticalScrollIndicator={false}>
          <View style={{ gap: spacing.md }}>
            <Text variant="heading">Nueva meta de ahorro</Text>
            <TextField
              label="Nombre de la meta"
              placeholder="Ej: Viaje a Cartagena, Fondo de emergencia"
              value={name}
              onChangeText={setName}
            />
            <AmountField
              label="Monto objetivo"
              value={targetAmount}
              onChangeValue={setTargetAmount}
            />
            <DateField
              label="Fecha límite (opcional)"
              value={deadline}
              onChange={setDeadline}
              allowClear
            />

            <View style={{ gap: spacing.xs }}>
              <Text variant="label" color="inkMuted">
                Ícono
              </Text>
              <View style={[styles.pickerRow, { gap: spacing.xs }]}>
                {GOAL_ICONS.map((iconName) => {
                  const selected = selectedIcon === iconName;
                  return (
                    <Pressable
                      key={iconName}
                      onPress={() => setSelectedIcon(iconName)}
                      style={[
                        styles.iconChoice,
                        {
                          backgroundColor: selected ? colors.primarySoft : colors.surface2,
                          borderColor: selected ? colors.primary : 'transparent',
                        },
                      ]}
                    >
                      <CategoryIcon
                        name={iconName}
                        size={20}
                        color={selected ? colors.primary : colors.inkMuted}
                      />
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={{ gap: spacing.xs }}>
              <Text variant="label" color="inkMuted">
                Color
              </Text>
              <View style={[styles.pickerRow, { gap: spacing.sm }]}>
                {categoryColors.map((pair, idx) => {
                  const fg = isDark ? pair.dark.fg : pair.light.fg;
                  const active = selectedColor === pair.light.fg;
                  return (
                    <Pressable
                      key={idx}
                      onPress={() => setSelectedColor(pair.light.fg)}
                      style={[
                        styles.colorDot,
                        {
                          backgroundColor: fg,
                          borderWidth: active ? 3 : 0,
                          borderColor: colors.ink,
                        },
                      ]}
                    />
                  );
                })}
              </View>
            </View>

            {error ? (
              <Text variant="caption" color="danger">
                {error}
              </Text>
            ) : null}

            <Button
              label="Crear meta"
              size="lg"
              variant="primary"
              disabled={!name.trim() || targetAmount <= 0}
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
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flexOne: {
    flex: 1,
    marginRight: 8,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  pickerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  iconChoice: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
  },
});
