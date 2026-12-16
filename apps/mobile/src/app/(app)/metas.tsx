import { formatCOP, type GoalStatus } from '@numis/shared';
import { router } from 'expo-router';
import { Plus, Target } from 'phosphor-react-native';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useGoalActions, useGoals } from '@/features/goals/hooks';
import { es } from '@/i18n/es';
import { useTheme } from '@/theme';
import {
  Button,
  Card,
  Sheet,
  Skeleton,
  TerracotaBackdrop,
  Text,
  TextField,
  friendlyErrorMessage,
} from '@/ui';

const STATUS_LABELS: Record<GoalStatus, { text: string; color: 'income' | 'warning' | 'primary' | 'inkMuted' }> = {
  active: { text: 'Activa', color: 'primary' },
  expired: { text: 'Vencida', color: 'warning' },
  completed: { text: 'Cumplida', color: 'income' },
  archived: { text: 'Archivada', color: 'inkMuted' },
};

export default function GoalsScreen() {
  const { colors, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const overview = useGoals();
  const { create } = useGoalActions();

  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState('');
  const [targetStr, setTargetStr] = useState('');
  const [deadline, setDeadline] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleCreate = () => {
    const targetAmount = Number(targetStr.replaceAll(/\D/g, '')) || 0;
    if (!name.trim() || targetAmount <= 0) return;
    try {
      create({
        name: name.trim(),
        target_amount: targetAmount,
        icon: 'Target',
        color: '#B5562F',
        deadline: deadline.trim() || null,
      });
      setName('');
      setTargetStr('');
      setDeadline('');
      setError(null);
      setCreateOpen(false);
    } catch (e) {
      setError(friendlyErrorMessage(e instanceof Error ? e.message : 'Revisa los datos de la meta') ?? null);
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
        <View style={styles.headerRow}>
          <View>
            <Text variant="title">{es.goals.title}</Text>
            {overview ? (
              <Text variant="caption" color="inkMuted" tabularNums>
                Total ahorrado: {formatCOP(overview.totalSaved)}
              </Text>
            ) : null}
          </View>
          <Button
            label="Nueva meta"
            variant="primary"
            onPress={() => setCreateOpen(true)}
            icon={<Plus size={18} color={colors.onPrimary} />}
          />
        </View>

        {overview === undefined ? (
          <Card style={{ gap: spacing.sm }}>
            <Skeleton height={80} />
            <Skeleton height={80} />
          </Card>
        ) : overview.goals.length === 0 ? (
          <Card style={{ gap: spacing.sm, alignItems: 'center', paddingVertical: spacing.xl }}>
            <Target size={32} weight="duotone" color={colors.primary} />
            <Text variant="subtitle">Todavía no tienes metas</Text>
            <Text variant="body" color="inkMuted" style={styles.centered}>
              Crea tu primera meta y te calculamos cuánto ahorrar al día, a la semana o al mes.
            </Text>
          </Card>
        ) : (
          overview.goals.map((goal) => {
            const badge = STATUS_LABELS[goal.status];
            const pct = Math.min(100, Math.round(goal.progress * 100));
            return (
              <Pressable
                key={goal.id}
                onPress={() => router.push(`/(app)/meta/${goal.id}` as never)}
              >
                <Card style={{ gap: spacing.sm }}>
                  <View style={styles.rowBetween}>
                    <Text variant="heading" numberOfLines={1} style={styles.flexOne}>
                      {goal.name}
                    </Text>
                    <View
                      style={[
                        styles.statusPill,
                        { backgroundColor: colors.surface2 },
                      ]}
                    >
                      <Text variant="micro" color={badge.color}>
                        {badge.text}
                      </Text>
                    </View>
                  </View>

                  <View style={[styles.progressTrack, { backgroundColor: colors.surface2 }]}>
                    <View
                      style={[
                        styles.progressFill,
                        {
                          width: `${pct}%`,
                          backgroundColor:
                            goal.status === 'completed'
                              ? colors.income
                              : goal.status === 'expired'
                                ? colors.warning
                                : colors.primary,
                        },
                      ]}
                    />
                  </View>

                  <View style={styles.rowBetween}>
                    <Text variant="label" tabularNums>
                      {formatCOP(goal.saved)} de {formatCOP(goal.target_amount)}
                    </Text>
                    <Text variant="caption" color="inkMuted" tabularNums>
                      {pct}%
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
        <View style={{ gap: spacing.md }}>
          <Text variant="heading">Nueva meta de ahorro</Text>
          <TextField
            label="Nombre de la meta"
            placeholder="Ej: Viaje a Cartagena, Fondo de emergencia"
            value={name}
            onChangeText={setName}
          />
          <TextField
            label="Monto objetivo"
            placeholder="600000"
            keyboardType="number-pad"
            value={targetStr}
            onChangeText={(t) => setTargetStr(t.replaceAll(/\D/g, '').slice(0, 12))}
          />
          <TextField
            label="Fecha límite (opcional · AAAA-MM-DD)"
            placeholder="2027-06-30"
            value={deadline}
            onChangeText={setDeadline}
            error={error ?? undefined}
          />
          <Button
            label="Crear meta"
            variant="primary"
            disabled={!name.trim() || (Number(targetStr) || 0) <= 0}
            onPress={handleCreate}
          />
        </View>
      </Sheet>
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
    gap: 12,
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
  progressTrack: {
    height: 8,
    borderRadius: 999,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
  },
  centered: {
    textAlign: 'center',
  },
});
