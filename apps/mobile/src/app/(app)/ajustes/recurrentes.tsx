import { formatCOP, type RecurringFrequency } from '@numis/shared';
import { router } from 'expo-router';
import { Check, Pause, PencilSimple, Play, Plus, Repeat, Trash, X } from 'phosphor-react-native';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { usePendingConfirmations, useRecurring, useRecurringActions } from '@/features/smart/hooks';
import { useCategories, usePockets } from '@/features/transactions/hooks';
import { useTheme } from '@/theme';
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
  ScreenHeader,
  SegmentedControl,
  Sheet,
  Skeleton,
  TerracotaBackdrop,
  Text,
  TextField,
  friendlyErrorMessage,
  resolveCategoryPair,
  usePrivacy,
} from '@/ui';

const CADENCE_LABELS: Record<RecurringFrequency, string> = {
  daily: 'Diario',
  weekly: 'Semanal',
  biweekly: 'Quincenal',
  monthly: 'Mensual',
};

export default function RecurringScreen() {
  const { colors, isDark, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const rules = useRecurring();
  const { create, update, pause, resume, remove } = useRecurringActions();
  const { items: pendingItems, confirm, dismiss } = usePendingConfirmations();
  const hidden = usePrivacy((s) => s.hidden);

  const [open, setOpen] = useState(false);
  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<'expense' | 'income'>('expense');
  const [amount, setAmount] = useState(0);
  const [cadence, setCadence] = useState<RecurringFrequency>('monthly');
  const [autoConfirm, setAutoConfirm] = useState(true);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [pocketId, setPocketId] = useState<string | null>(null);
  const [startDate, setStartDate] = useState<string | null>(() =>
    new Date().toISOString().slice(0, 10),
  );
  const [error, setError] = useState<string | null>(null);
  const [deleteRuleId, setDeleteRuleId] = useState<string | null>(null);

  const { categories = [] } = useCategories(kind);
  const { pockets = [] } = usePockets();

  const activeCategoryId = categoryId ?? categories[0]?.id ?? null;
  const activePocketId = pocketId ?? pockets[0]?.id ?? null;

  const handleCreateOrUpdate = () => {
    if (!title.trim() || amount <= 0 || !activeCategoryId || !activePocketId || !startDate) {
      return;
    }
    try {
      if (editingRuleId) {
        update(editingRuleId, {
          label: title.trim(),
          amount,
          category_id: activeCategoryId,
          pocket_id: activePocketId,
          frequency: cadence,
          auto_confirm: autoConfirm,
        });
      } else {
        create({
          label: title.trim(),
          type: kind,
          amount,
          category_id: activeCategoryId,
          pocket_id: activePocketId,
          frequency: cadence,
          anchor_date: startDate,
          auto_confirm: autoConfirm,
        });
      }
      setEditingRuleId(null);
      setTitle('');
      setAmount(0);
      setCategoryId(null);
      setPocketId(null);
      setError(null);
      setOpen(false);
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'No se pudo guardar el recurrente';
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
          title="Recurrentes"
          onBack={() => router.back()}
          action={
            <Button
              label="Nuevo"
              size="sm"
              variant="primary"
              onPress={() => {
                setEditingRuleId(null);
                setTitle('');
                setAmount(0);
                setCategoryId(null);
                setPocketId(null);
                setError(null);
                setOpen(true);
              }}
              icon={<Plus size={16} color={colors.onPrimary} />}
            />
          }
        />

        {/* Pending confirmations */}
        {pendingItems && pendingItems.length > 0 ? (
          <Card style={{ gap: spacing.sm, backgroundColor: colors.primarySoft }}>
            <Text variant="label" color="primary">
              Por confirmar ({pendingItems.length})
            </Text>
            {pendingItems.map((p) => (
              <View key={p.id} style={styles.pendingRow}>
                <View style={styles.flexOne}>
                  <Text variant="label" numberOfLines={2}>
                    {p.rule.label}
                  </Text>
                  <Text variant="caption" color="inkMuted" tabularNums>
                    {hidden ? '••••••' : formatCOP(p.rule.amount)} · {p.scheduled_for}
                  </Text>
                </View>
                <View style={[styles.row, { gap: spacing.xs }]}>
                  <Button
                    label="Ya pagué"
                    size="sm"
                    variant="primary"
                    onPress={() => confirm(p.id)}
                    icon={<Check size={14} color={colors.onPrimary} />}
                  />
                  <Pressable
                    onPress={() => dismiss(p.id)}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel="Omitir esta vez"
                  >
                    <X size={18} color={colors.inkMuted} />
                  </Pressable>
                </View>
              </View>
            ))}
          </Card>
        ) : null}

        {rules === undefined ? (
          <Card style={{ gap: spacing.sm }}>
            <Skeleton height={64} />
            <Skeleton height={64} />
          </Card>
        ) : rules.length === 0 ? (
          <EmptyState
            icon={<Repeat size={28} color={colors.primary} />}
            title="Sin movimientos recurrentes"
            description="Programa tu arriendo, suscripciones o sueldo para no olvidarlos cada mes."
            actionLabel="Crear recurrente"
            onAction={() => setOpen(true)}
          />
        ) : (
          rules.map((item) => (
            <Card
              key={item.id}
              style={[styles.ruleCard, item.paused ? { opacity: 0.65 } : undefined]}
            >
              <View style={styles.rowBetween}>
                <View style={[styles.row, { gap: spacing.sm, flex: 1 }]}>
                  <Repeat size={18} weight="duotone" color={colors.primary} />
                  <View style={styles.flexOne}>
                    <View style={[styles.row, { gap: spacing.xs }]}>
                      <Text variant="heading" numberOfLines={1} style={styles.flexOne}>
                        {item.label}
                      </Text>
                      <View
                        style={{
                          backgroundColor:
                            item.type === 'income' ? colors.incomeSoft : colors.surface2,
                          paddingHorizontal: 8,
                          paddingVertical: 2,
                          borderRadius: 999,
                        }}
                      >
                        <Text
                          variant="micro"
                          color={item.type === 'income' ? 'income' : 'inkMuted'}
                        >
                          {item.type === 'income' ? 'Ingreso' : 'Gasto'}
                        </Text>
                      </View>
                    </View>
                    <Text variant="caption" color="inkMuted">
                      {CADENCE_LABELS[item.frequency]} ·{' '}
                      {item.paused ? 'Pausado' : item.next ? `Próximo: ${item.next}` : 'Finalizado'}
                    </Text>
                  </View>
                </View>
                <AmountText amount={item.amount} type={item.type} variant="label" />
              </View>

              <View style={styles.rowBetween}>
                <Text variant="micro" color="inkMuted">
                  {item.auto_confirm ? 'Se anota automáticamente' : 'Te preguntamos antes'}
                </Text>
                <View style={[styles.row, { gap: spacing.sm }]}>
                  <Pressable
                    onPress={() => {
                      setEditingRuleId(item.id);
                      setKind(item.type);
                      setTitle(item.label);
                      setAmount(item.amount);
                      setCadence(item.frequency);
                      setAutoConfirm(item.auto_confirm);
                      setCategoryId(item.category_id);
                      setPocketId(item.pocket_id);
                      setError(null);
                      setOpen(true);
                    }}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={`Editar ${item.label}`}
                  >
                    <PencilSimple size={16} color={colors.inkMuted} />
                  </Pressable>
                  <Pressable
                    onPress={() => (item.paused ? resume(item.id) : pause(item.id))}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={item.paused ? 'Reanudar' : 'Pausar'}
                  >
                    {item.paused ? (
                      <Play size={16} color={colors.primary} />
                    ) : (
                      <Pause size={16} color={colors.inkMuted} />
                    )}
                  </Pressable>
                  <Pressable
                    onPress={() => setDeleteRuleId(item.id)}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={`Eliminar ${item.label}`}
                  >
                    <Trash size={16} color={colors.danger} />
                  </Pressable>
                </View>
              </View>
            </Card>
          ))
        )}
      </ScrollView>

      <Sheet
        visible={open}
        onClose={() => {
          setEditingRuleId(null);
          setOpen(false);
        }}
      >
        <ScrollView showsVerticalScrollIndicator={false}>
          <View style={{ gap: spacing.md }}>
            <Text variant="heading">
              {editingRuleId ? 'Editar movimiento recurrente' : 'Nuevo movimiento recurrente'}
            </Text>

            <SegmentedControl<'expense' | 'income'>
              options={[
                { value: 'expense', label: 'Gasto' },
                { value: 'income', label: 'Ingreso' },
              ]}
              value={kind}
              onChange={(next) => {
                setKind(next);
                setCategoryId(null);
              }}
            />

            <TextField
              label="Descripción"
              placeholder="Ej: Arriendo, Internet, Sueldo"
              value={title}
              onChangeText={setTitle}
            />

            <AmountField
              label="Monto"
              value={amount}
              onChangeValue={setAmount}
              error={error ?? undefined}
            />

            <DateField label="Fecha de inicio" value={startDate} onChange={setStartDate} />

            <View style={{ gap: spacing.xs }}>
              <Text variant="label" color="inkMuted">
                Categoría
              </Text>
              <View style={[styles.chipsWrap, { gap: spacing.xs }]}>
                {categories.map((cat) => {
                  const selected = cat.id === activeCategoryId;
                  const pair = resolveCategoryPair(cat.color, isDark);
                  return (
                    <Chip
                      key={cat.id}
                      label={cat.name}
                      selected={selected}
                      onPress={() => setCategoryId(cat.id)}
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

            <View style={{ gap: spacing.xs }}>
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
            </View>

            <View style={{ gap: spacing.xs }}>
              <Text variant="label" color="inkMuted">
                Frecuencia
              </Text>
              <View style={[styles.chipsWrap, { gap: spacing.xs }]}>
                {(Object.keys(CADENCE_LABELS) as RecurringFrequency[]).map((key) => (
                  <Chip
                    key={key}
                    label={CADENCE_LABELS[key]}
                    selected={cadence === key}
                    onPress={() => setCadence(key)}
                  />
                ))}
              </View>
            </View>

            <View style={{ gap: spacing.xs }}>
              <Text variant="label" color="inkMuted">
                Modo de registro
              </Text>
              <View style={[styles.chipsWrap, { gap: spacing.xs }]}>
                <Chip
                  label="Automático"
                  selected={autoConfirm}
                  onPress={() => setAutoConfirm(true)}
                />
                <Chip
                  label="Preguntar antes"
                  selected={!autoConfirm}
                  onPress={() => setAutoConfirm(false)}
                />
              </View>
            </View>

            <Button
              label="Guardar recurrente"
              size="lg"
              variant="primary"
              disabled={!title.trim() || amount <= 0 || !activeCategoryId || !activePocketId}
              onPress={handleCreateOrUpdate}
            />
          </View>
        </ScrollView>
      </Sheet>

      <ConfirmSheet
        visible={deleteRuleId !== null}
        title="¿Eliminar recurrente?"
        description="Se detendrán los próximos cobros o ingresos programados. Los ya registrados no cambian."
        confirmLabel="Eliminar"
        destructive
        onConfirm={() => {
          if (deleteRuleId) remove(deleteRuleId);
          setDeleteRuleId(null);
        }}
        onCancel={() => setDeleteRuleId(null)}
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
  ruleCard: {
    gap: 10,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pendingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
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
