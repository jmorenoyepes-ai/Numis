import { router } from 'expo-router';
import { Check, Plus, Repeat } from 'phosphor-react-native';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useRecurringPreview, type RecurringPreviewItem } from '@/features/smart/useSmartPreview';
import { useCategories, usePockets } from '@/features/transactions/hooks';
import { useTheme } from '@/theme';
import {
  AmountField,
  AmountText,
  Button,
  Card,
  CategoryIcon,
  Chip,
  DateField,
  EmptyState,
  ScreenHeader,
  SegmentedControl,
  Sheet,
  TerracotaBackdrop,
  Text,
  TextField,
  resolveCategoryPair,
} from '@/ui';

const CADENCE_LABELS: Record<RecurringPreviewItem['cadence'], string> = {
  daily: 'Diario',
  weekly: 'Semanal',
  biweekly: 'Quincenal',
  monthly: 'Mensual',
};

export default function RecurringScreen() {
  const { colors, isDark, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const { items, confirmPending, addRecurring } = useRecurringPreview();

  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<'expense' | 'income'>('expense');
  const [amount, setAmount] = useState(0);
  const [cadence, setCadence] = useState<RecurringPreviewItem['cadence']>('monthly');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [pocketId, setPocketId] = useState<string | null>(null);
  const [startDate, setStartDate] = useState<string | null>(() =>
    new Date().toISOString().slice(0, 10),
  );

  const { categories = [] } = useCategories(kind);
  const { pockets = [] } = usePockets();

  const activeCategoryId = categoryId ?? categories[0]?.id ?? null;
  const activePocketId = pocketId ?? pockets[0]?.id ?? null;

  const handleCreate = () => {
    if (!title.trim() || amount <= 0) return;
    addRecurring({
      title: title.trim(),
      type: kind,
      amount,
      cadence,
      nextDate: startDate ? `Inicio ${startDate}` : CADENCE_LABELS[cadence],
      mode: 'auto',
    });
    setTitle('');
    setAmount(0);
    setCategoryId(null);
    setPocketId(null);
    setOpen(false);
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
              onPress={() => setOpen(true)}
              icon={<Plus size={16} color={colors.onPrimary} />}
            />
          }
        />

        {items.length === 0 ? (
          <EmptyState
            icon={<Repeat size={28} color={colors.primary} />}
            title="Sin movimientos recurrentes"
            description="Programa tu arriendo, suscripciones o sueldo para no olvidarlos cada mes."
            actionLabel="Crear recurrente"
            onAction={() => setOpen(true)}
          />
        ) : (
          items.map((item) => (
            <Card key={item.id} style={{ gap: spacing.sm }}>
              <View style={styles.rowBetween}>
                <View style={[styles.row, { gap: spacing.sm, flex: 1 }]}>
                  <Repeat size={18} weight="duotone" color={colors.primary} />
                  <View style={styles.flexOne}>
                    <Text variant="heading" numberOfLines={1}>
                      {item.title}
                    </Text>
                    <Text variant="caption" color="inkMuted">
                      {CADENCE_LABELS[item.cadence]} · {item.nextDate}
                    </Text>
                  </View>
                </View>
                <AmountText amount={item.amount} type={item.type} variant="label" />
              </View>

              {item.pendingConfirm ? (
                <Button
                  label="Confirmar movimiento de este mes"
                  variant="secondary"
                  onPress={() => confirmPending(item.id)}
                  icon={<Check size={16} color={colors.income} />}
                />
              ) : (
                <Text variant="micro" color="inkMuted">
                  {item.mode === 'auto' ? 'Se anota automáticamente' : 'Por confirmar'}
                </Text>
              )}
            </Card>
          ))
        )}
      </ScrollView>

      <Sheet visible={open} onClose={() => setOpen(false)}>
        <ScrollView showsVerticalScrollIndicator={false}>
          <View style={{ gap: spacing.md }}>
            <Text variant="heading">Nuevo movimiento recurrente</Text>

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
            />

            <DateField
              label="Fecha de inicio"
              value={startDate}
              onChange={setStartDate}
            />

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
                {(Object.keys(CADENCE_LABELS) as RecurringPreviewItem['cadence'][]).map(
                  (key) => (
                    <Chip
                      key={key}
                      label={CADENCE_LABELS[key]}
                      selected={cadence === key}
                      onPress={() => setCadence(key)}
                    />
                  ),
                )}
              </View>
            </View>

            <Button
              label="Guardar recurrente"
              size="lg"
              variant="primary"
              disabled={!title.trim() || amount <= 0}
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
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
});
