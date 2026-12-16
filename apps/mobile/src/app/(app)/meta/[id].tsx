import { formatCOP } from '@numis/shared';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowDownLeft, ArrowLeft, ArrowUpRight, Confetti } from 'phosphor-react-native';
import React, { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useGoal, useGoalActions } from '@/features/goals/hooks';
import { useQuickAddModal } from '@/features/transactions/QuickAddContext';
import { usePockets } from '@/features/transactions/hooks';
import { useTheme } from '@/theme';
import {
  AmountText,
  Button,
  Card,
  Chip,
  Sheet,
  Skeleton,
  TerracotaBackdrop,
  Text,
  TextField,
  friendlyErrorMessage,
} from '@/ui';

export default function GoalDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const goal = useGoal(id);
  const { deposit, withdraw, update } = useGoalActions();
  const { pockets = [] } = usePockets();
  const { showUndoToast } = useQuickAddModal();

  const [moneyMode, setMoneyMode] = useState<'deposit' | 'withdraw' | null>(null);
  const [amountStr, setAmountStr] = useState('');
  const [pocketId, setPocketId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [celebrating, setCelebrating] = useState(false);

  const [editOpen, setEditOpen] = useState(false);
  const [newDeadline, setNewDeadline] = useState('');
  const [newTargetStr, setNewTargetStr] = useState('');

  const activePocketId = pocketId ?? pockets[0]?.id ?? null;

  const handleMoneySubmit = () => {
    if (!goal || !activePocketId || !moneyMode) return;
    const amount = Number(amountStr.replaceAll(/\D/g, '')) || 0;
    if (amount <= 0) return;
    try {
      if (moneyMode === 'deposit') {
        const res = deposit({ goalId: goal.id, pocketId: activePocketId, amount });
        setMoneyMode(null);
        setAmountStr('');
        setError(null);
        if (res.completed) {
          setCelebrating(true);
          if (Platform.OS !== 'web') {
            void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          }
        } else {
          showUndoToast(res.message, () => undefined);
        }
      } else {
        const res = withdraw({ goalId: goal.id, pocketId: activePocketId, amount });
        setMoneyMode(null);
        setAmountStr('');
        setError(null);
        showUndoToast(res.message, () => undefined);
      }
    } catch (e) {
      setError(friendlyErrorMessage(e instanceof Error ? e.message : undefined) ?? null);
    }
  };

  const handleAdjustExpired = () => {
    if (!goal) return;
    const targetAmount = Number(newTargetStr.replaceAll(/\D/g, '')) || goal.target_amount;
    update(goal.id, {
      target_amount: targetAmount,
      ...(newDeadline.trim() ? { deadline: newDeadline.trim() } : {}),
    });
    setEditOpen(false);
  };

  const pct = goal ? Math.min(100, Math.round(goal.progress * 100)) : 0;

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
        <Pressable
          onPress={() => router.back()}
          hitSlop={10}
          style={[styles.backBtn, { gap: spacing.xs }]}
        >
          <ArrowLeft size={20} color={colors.ink} />
          <Text variant="title" numberOfLines={1}>
            {goal?.name ?? 'Meta'}
          </Text>
        </Pressable>

        {goal === undefined ? (
          <Card style={{ gap: spacing.md }}>
            <Skeleton height={44} />
            <Skeleton height={80} />
          </Card>
        ) : goal === null ? (
          <Card>
            <Text variant="body" color="inkMuted">
              Esta meta ya no existe.
            </Text>
          </Card>
        ) : (
          <>
            {celebrating || goal.status === 'completed' ? (
              <Card style={{ gap: spacing.sm, backgroundColor: colors.incomeSoft }}>
                <View style={[styles.row, { gap: spacing.sm }]}>
                  <Confetti size={24} weight="duotone" color={colors.income} />
                  <Text variant="heading" color="income">
                    ¡Lo lograste! Meta cumplida
                  </Text>
                </View>
                <Text variant="body" color="income">
                  Ya completaste los {formatCOP(goal.target_amount)} para {goal.name}.
                </Text>
              </Card>
            ) : null}

            <Card style={{ gap: spacing.md }}>
              <Text variant="amountXl" tabularNums>
                {formatCOP(goal.saved)}
              </Text>
              <Text variant="caption" color="inkMuted" tabularNums>
                Objetivo: {formatCOP(goal.target_amount)} · Te faltan {formatCOP(goal.remaining)} (
                {pct}%)
              </Text>

              <View style={[styles.progressTrack, { backgroundColor: colors.surface2 }]}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      width: `${pct}%`,
                      backgroundColor:
                        goal.status === 'completed' ? colors.income : colors.primary,
                    },
                  ]}
                />
              </View>

              <View style={[styles.actionsRow, { gap: spacing.sm }]}>
                <Button
                  label="Aportar"
                  variant="primary"
                  onPress={() => {
                    setError(null);
                    setMoneyMode('deposit');
                  }}
                  icon={<ArrowUpRight size={18} color={colors.onPrimary} />}
                  style={styles.flexBtn}
                />
                <Button
                  label="Retirar"
                  variant="secondary"
                  disabled={goal.saved <= 0}
                  onPress={() => {
                    setError(null);
                    setMoneyMode('withdraw');
                  }}
                  icon={<ArrowDownLeft size={18} color={colors.ink} />}
                  style={styles.flexBtn}
                />
              </View>
            </Card>

            {goal.status === 'expired' ? (
              <Card style={{ gap: spacing.sm }}>
                <Text variant="heading" color="warning">
                  Se pasó la fecha de esta meta
                </Text>
                <Text variant="body" color="inkMuted">
                  ¿Le damos más tiempo o ajustamos el monto?
                </Text>
                <Button
                  label="Extender plazo o ajustar monto"
                  variant="secondary"
                  onPress={() => {
                    setNewDeadline(goal.deadline ?? '');
                    setNewTargetStr(String(goal.target_amount));
                    setEditOpen(true);
                  }}
                />
              </Card>
            ) : null}

            {goal.plan ? (
              <Card style={{ gap: spacing.xs }}>
                <Text variant="label" color="inkMuted">
                  Tu plan de ahorro
                </Text>
                <Text variant="body" tabularNums>
                  {formatCOP(goal.plan.daily)} al día · {formatCOP(goal.plan.weekly)} a la semana ·{' '}
                  {formatCOP(goal.plan.monthly)} al mes
                </Text>
              </Card>
            ) : goal.scenarios.length > 0 ? (
              <Card style={{ gap: spacing.xs }}>
                <Text variant="label" color="inkMuted">
                  Escenarios sugeridos
                </Text>
                {goal.scenarios.map((s, idx) => (
                  <Text key={idx} variant="caption" color="inkMuted" tabularNums>
                    • Ahorrando {formatCOP(s.dailyAmount)} al día llegas en {s.days} días (
                    {new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'short' }).format(
                      s.reachedOn,
                    )}
                    ).
                  </Text>
                ))}
              </Card>
            ) : null}

            <Card style={{ gap: spacing.sm }}>
              <Text variant="label" color="inkMuted">
                Historial de aportes y retiros
              </Text>
              {goal.movements.length === 0 ? (
                <Text variant="body" color="inkMuted">
                  Todavía no hay aportes en esta meta.
                </Text>
              ) : (
                goal.movements.map((m) => (
                  <View key={m.id} style={styles.historyRow}>
                    <Text variant="label">
                      {m.type === 'goal_deposit' ? 'Aporte' : 'Retiro'}
                    </Text>
                    <AmountText
                      amount={m.amount}
                      type={m.type === 'goal_deposit' ? 'income' : 'expense'}
                      variant="label"
                    />
                  </View>
                ))
              )}
            </Card>
          </>
        )}
      </ScrollView>

      <Sheet visible={moneyMode !== null} onClose={() => setMoneyMode(null)}>
        <View style={{ gap: spacing.md }}>
          <Text variant="heading">
            {moneyMode === 'deposit' ? 'Aportar a la meta' : 'Retirar de la meta'}
          </Text>

          <Text variant="label" color="inkMuted">
            Bolsillo
          </Text>
          <View style={[styles.chipsWrap, { gap: spacing.xs }]}>
            {pockets.map((p) => (
              <Chip
                key={p.id}
                label={p.name}
                selected={p.id === activePocketId}
                onPress={() => setPocketId(p.id)}
              />
            ))}
          </View>

          <TextField
            label="Monto"
            placeholder="50000"
            keyboardType="number-pad"
            value={amountStr}
            onChangeText={(t) => setAmountStr(t.replaceAll(/\D/g, '').slice(0, 12))}
            error={error ?? undefined}
          />

          <Button
            label={moneyMode === 'deposit' ? 'Confirmar aporte' : 'Confirmar retiro'}
            variant="primary"
            disabled={(Number(amountStr) || 0) <= 0}
            onPress={handleMoneySubmit}
          />
        </View>
      </Sheet>

      <Sheet visible={editOpen} onClose={() => setEditOpen(false)}>
        <View style={{ gap: spacing.md }}>
          <Text variant="heading">Ajustar meta</Text>
          <TextField
            label="Nueva fecha límite (AAAA-MM-DD)"
            value={newDeadline}
            onChangeText={setNewDeadline}
          />
          <TextField
            label="Nuevo monto objetivo"
            keyboardType="number-pad"
            value={newTargetStr}
            onChangeText={(t) => setNewTargetStr(t.replaceAll(/\D/g, '').slice(0, 12))}
          />
          <Button label="Guardar ajustes" variant="primary" onPress={handleAdjustExpired} />
        </View>
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  progressTrack: {
    height: 10,
    borderRadius: 999,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
  },
  actionsRow: {
    flexDirection: 'row',
  },
  flexBtn: {
    flex: 1,
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
});
