import { formatCOP } from '@numis/shared';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import {
  Archive,
  ArrowDownLeft,
  ArrowUpRight,
  Confetti,
  PencilSimple,
} from 'phosphor-react-native';
import React, { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useGoal, useGoalActions, useGoalRoom } from '@/features/goals/hooks';
import { useQuickAddModal } from '@/features/transactions/QuickAddContext';
import { usePockets } from '@/features/transactions/hooks';
import { categoryColors, useTheme } from '@/theme';
import {
  AmountField,
  AmountText,
  Button,
  Card,
  CategoryIcon,
  Chip,
  ConfirmSheet,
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
  usePrivacy,
} from '@/ui';

const GOAL_ICONS = ['Target', 'Airplane', 'House', 'GraduationCap', 'Car', 'PiggyBank'] as const;

export default function GoalDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors, isDark, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const goal = useGoal(id);
  const { deposit, withdraw, update, archive } = useGoalActions();
  const { pockets = [] } = usePockets();
  const { showUndoToast } = useQuickAddModal();
  const hidden = usePrivacy((s) => s.hidden);

  const [moneyMode, setMoneyMode] = useState<'deposit' | 'withdraw' | null>(null);
  const [moneyAmount, setMoneyAmount] = useState(0);
  const [pocketId, setPocketId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [celebrating, setCelebrating] = useState(false);

  const [editOpen, setEditOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editTarget, setEditTarget] = useState(0);
  const [editDeadline, setEditDeadline] = useState<string | null>(null);
  const [editIcon, setEditIcon] = useState('Target');
  const [editColor, setEditColor] = useState<string>(categoryColors[0].light.fg);
  const [editError, setEditError] = useState<string | null>(null);

  const [archiveOpen, setArchiveOpen] = useState(false);
  const [archiveError, setArchiveError] = useState<string | null>(null);

  const activePocketId = pocketId ?? pockets[0]?.id ?? null;
  const room = useGoalRoom(goal?.id, activePocketId ?? undefined);
  const depositOverMax =
    moneyMode === 'deposit' && room !== null && room !== undefined && moneyAmount > room.max;

  const openEditSheet = () => {
    if (!goal) return;
    setEditName(goal.name);
    setEditTarget(goal.target_amount);
    setEditDeadline(goal.deadline ?? null);
    setEditIcon(goal.icon);
    setEditColor(goal.color);
    setEditError(null);
    setEditOpen(true);
  };

  const handleMoneySubmit = () => {
    if (!goal || !activePocketId || !moneyMode || moneyAmount <= 0) return;
    if (moneyMode === 'deposit') {
      const selectedPocket = pockets.find((p) => p.id === activePocketId);
      if (selectedPocket && moneyAmount > selectedPocket.balance) {
        setError(
          `Este monto supera tu saldo disponible en ${selectedPocket.name} (${formatCOP(selectedPocket.balance)}).`,
        );
        return;
      }
      if (goal.saved + moneyAmount > goal.target_amount) {
        const remaining = Math.max(0, goal.target_amount - goal.saved);
        setError(
          remaining === 0
            ? `Esta meta ya alcanzó su objetivo de ${formatCOP(goal.target_amount)}.`
            : `Con este aporte superarías el objetivo de ${formatCOP(goal.target_amount)}. Te faltan ${formatCOP(remaining)}.`,
        );
        return;
      }
    }
    try {
      if (moneyMode === 'deposit') {
        const res = deposit({ goalId: goal.id, pocketId: activePocketId, amount: moneyAmount });
        setMoneyMode(null);
        setMoneyAmount(0);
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
        const res = withdraw({ goalId: goal.id, pocketId: activePocketId, amount: moneyAmount });
        setMoneyMode(null);
        setMoneyAmount(0);
        setError(null);
        showUndoToast(res.message, () => undefined);
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'No se pudo completar el movimiento';
      setError(friendlyErrorMessage(msg) ?? msg);
    }
  };

  const handleSaveEdit = () => {
    if (!goal || !editName.trim() || editTarget <= 0) return;
    if (moneyMode === 'deposit') {
      const selectedPocket = pockets.find((p) => p.id === activePocketId);
      if (selectedPocket && moneyAmount > selectedPocket.balance) {
        setError(
          `Este monto supera tu saldo disponible en ${selectedPocket.name} (${formatCOP(selectedPocket.balance)}).`,
        );
        return;
      }
      if (goal.saved + moneyAmount > goal.target_amount) {
        const remaining = Math.max(0, goal.target_amount - goal.saved);
        setError(
          remaining === 0
            ? `Esta meta ya alcanzó su objetivo de ${formatCOP(goal.target_amount)}.`
            : `Con este aporte superarías el objetivo de ${formatCOP(goal.target_amount)}. Te faltan ${formatCOP(remaining)}.`,
        );
        return;
      }
    }
    try {
      update(goal.id, {
        name: editName.trim(),
        target_amount: editTarget,
        deadline: editDeadline,
        icon: editIcon,
        color: editColor,
      });
      setEditOpen(false);
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'No se pudo guardar los cambios';
      setEditError(friendlyErrorMessage(msg) ?? msg);
    }
  };

  const handleArchive = () => {
    if (!goal) return;
    if (moneyMode === 'deposit') {
      const selectedPocket = pockets.find((p) => p.id === activePocketId);
      if (selectedPocket && moneyAmount > selectedPocket.balance) {
        setError(
          `Este monto supera tu saldo disponible en ${selectedPocket.name} (${formatCOP(selectedPocket.balance)}).`,
        );
        return;
      }
      if (goal.saved + moneyAmount > goal.target_amount) {
        const remaining = Math.max(0, goal.target_amount - goal.saved);
        setError(
          remaining === 0
            ? `Esta meta ya alcanzó su objetivo de ${formatCOP(goal.target_amount)}.`
            : `Con este aporte superarías el objetivo de ${formatCOP(goal.target_amount)}. Te faltan ${formatCOP(remaining)}.`,
        );
        return;
      }
    }
    try {
      archive(goal.id, true);
      setArchiveOpen(false);
      router.back();
    } catch (e) {
      setArchiveOpen(false);
      const msg = e instanceof Error ? e.message : 'No se pudo archivar la meta';
      setArchiveError(friendlyErrorMessage(msg) ?? msg);
    }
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
        <ScreenHeader
          title={goal?.name ?? 'Meta'}
          onBack={() => router.back()}
          action={
            goal ? (
              <View style={[styles.row, { gap: spacing.sm }]}>
                <Pressable
                  onPress={openEditSheet}
                  hitSlop={10}
                  accessibilityRole="button"
                  accessibilityLabel="Editar meta"
                >
                  <PencilSimple size={20} color={colors.ink} />
                </Pressable>
                <Pressable
                  onPress={() => {
                    setArchiveError(null);
                    setArchiveOpen(true);
                  }}
                  hitSlop={10}
                  accessibilityRole="button"
                  accessibilityLabel="Archivar meta"
                >
                  <Archive size={20} color={colors.inkMuted} />
                </Pressable>
              </View>
            ) : undefined
          }
        />

        {archiveError ? (
          <Card style={{ backgroundColor: colors.surface2 }}>
            <Text variant="caption" color="danger">
              {archiveError}
            </Text>
          </Card>
        ) : null}

        {goal === undefined ? (
          <Card style={{ gap: spacing.md }}>
            <Skeleton height={44} />
            <Skeleton height={80} />
          </Card>
        ) : goal === null ? (
          <EmptyState
            title="Esta meta ya no existe"
            description="Es posible que haya sido archivada o eliminada."
            actionLabel="Volver"
            onAction={() => router.back()}
          />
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
                  Ya completaste los {hidden ? '••••••' : formatCOP(goal.target_amount)} para{' '}
                  {goal.name}.
                </Text>
              </Card>
            ) : null}

            <Card style={{ gap: spacing.md }}>
              <Text
                variant="amountXl"
                tabularNums
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.5}
              >
                {hidden ? '$ ••••••' : formatCOP(goal.saved)}
              </Text>
              <Text variant="caption" color="inkMuted" tabularNums>
                Objetivo: {hidden ? '••••••' : formatCOP(goal.target_amount)} · Te faltan{' '}
                {hidden ? '••••••' : formatCOP(goal.remaining)} ({hidden ? '••%' : `${pct}%`})
              </Text>

              <ProgressBar
                progress={hidden ? 0 : goal.progress}
                color={goal.status === 'completed' ? colors.income : colors.primary}
              />

              <View style={[styles.actionsRow, { gap: spacing.sm }]}>
                <Button
                  label="Aportar"
                  variant="primary"
                  onPress={() => {
                    setError(null);
                    setMoneyAmount(0);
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
                    setMoneyAmount(0);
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
                  onPress={openEditSheet}
                />
              </Card>
            ) : null}

            {goal.plan ? (
              <Card style={{ gap: spacing.xs }}>
                <Text variant="label" color="inkMuted">
                  Tu plan de ahorro
                </Text>
                <Text variant="body" tabularNums>
                  {hidden
                    ? '•••• al día · •••• a la semana · •••• al mes'
                    : `${formatCOP(goal.plan.daily)} al día · ${formatCOP(goal.plan.weekly)} a la semana · ${formatCOP(goal.plan.monthly)} al mes`}
                </Text>
              </Card>
            ) : goal.scenarios.length > 0 ? (
              <Card style={{ gap: spacing.xs }}>
                <Text variant="label" color="inkMuted">
                  Escenarios sugeridos
                </Text>
                {goal.scenarios.map((s, idx) => (
                  <Text key={idx} variant="caption" color="inkMuted" tabularNums>
                    • Ahorrando {hidden ? '••••' : formatCOP(s.dailyAmount)} al día llegas en{' '}
                    {s.days} días (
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
                    <Text variant="label">{m.type === 'goal_deposit' ? 'Aporte' : 'Retiro'}</Text>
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

          <AmountField
            label="Monto"
            value={moneyAmount}
            onChangeValue={(v) => {
              setError(null);
              setMoneyAmount(v);
            }}
            error={error ?? undefined}
          />

          {moneyMode === 'deposit' && room ? (
            <Text variant="caption" color={depositOverMax ? 'danger' : 'inkMuted'} tabularNums>
              Máximo {hidden ? '••••••' : formatCOP(room.max)}
            </Text>
          ) : null}

          <Button
            label={moneyMode === 'deposit' ? 'Confirmar aporte' : 'Confirmar retiro'}
            size="lg"
            variant="primary"
            disabled={moneyAmount <= 0 || depositOverMax}
            onPress={handleMoneySubmit}
          />
        </View>
      </Sheet>

      <Sheet visible={editOpen} onClose={() => setEditOpen(false)}>
        <ScrollView showsVerticalScrollIndicator={false}>
          <View style={{ gap: spacing.md }}>
            <Text variant="heading">Editar meta</Text>
            <TextField label="Nombre" value={editName} onChangeText={setEditName} />
            <AmountField label="Monto objetivo" value={editTarget} onChangeValue={setEditTarget} />
            <DateField
              label="Fecha límite"
              value={editDeadline}
              onChange={setEditDeadline}
              allowClear
            />

            <View style={{ gap: spacing.xs }}>
              <Text variant="label" color="inkMuted">
                Ícono
              </Text>
              <View style={[styles.chipsWrap, { gap: spacing.xs }]}>
                {GOAL_ICONS.map((iconName) => {
                  const selected = editIcon === iconName;
                  return (
                    <Pressable
                      key={iconName}
                      onPress={() => setEditIcon(iconName)}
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
              <View style={[styles.chipsWrap, { gap: spacing.sm }]}>
                {categoryColors.map((pair, idx) => {
                  const fg = isDark ? pair.dark.fg : pair.light.fg;
                  const active = editColor === pair.light.fg;
                  return (
                    <Pressable
                      key={idx}
                      onPress={() => setEditColor(pair.light.fg)}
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

            {editError ? (
              <Text variant="caption" color="danger">
                {editError}
              </Text>
            ) : null}

            <Button
              label="Guardar cambios"
              size="lg"
              variant="primary"
              disabled={!editName.trim() || editTarget <= 0}
              onPress={handleSaveEdit}
            />
          </View>
        </ScrollView>
      </Sheet>

      <ConfirmSheet
        visible={archiveOpen}
        title="¿Archivar meta?"
        description="Si todavía tienes dinero guardado en esta meta, retíralo primero antes de archivarla."
        confirmLabel="Archivar meta"
        destructive
        onConfirm={handleArchive}
        onCancel={() => setArchiveOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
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
    alignItems: 'center',
  },
  iconChoice: {
    width: 40,
    height: 40,
    borderRadius: 20,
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
