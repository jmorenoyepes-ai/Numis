import { router } from 'expo-router';
import { ArrowLeft, Check, Plus, Repeat } from 'phosphor-react-native';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useRecurringPreview, type RecurringPreviewItem } from '@/features/smart/useSmartPreview';
import { useTheme } from '@/theme';
import { AmountText, Button, Card, Chip, Sheet, TerracotaBackdrop, Text, TextField } from '@/ui';

const CADENCE_LABELS: Record<RecurringPreviewItem['cadence'], string> = {
  daily: 'Diario',
  weekly: 'Semanal',
  biweekly: 'Quincenal',
  monthly: 'Mensual',
};

export default function RecurringScreen() {
  const { colors, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const { items, confirmPending, addRecurring } = useRecurringPreview();

  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [amountStr, setAmountStr] = useState('');
  const [cadence, setCadence] = useState<RecurringPreviewItem['cadence']>('monthly');

  const handleCreate = () => {
    const amount = Number(amountStr.replaceAll(/\D/g, '')) || 0;
    if (!title.trim() || amount <= 0) return;
    addRecurring({
      title: title.trim(),
      type: 'expense',
      amount,
      cadence,
      nextDate: CADENCE_LABELS[cadence],
      mode: 'auto',
    });
    setTitle('');
    setAmountStr('');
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
        <View style={styles.headerRow}>
          <Pressable
            onPress={() => router.back()}
            hitSlop={10}
            style={[styles.backBtn, { gap: spacing.xs }]}
          >
            <ArrowLeft size={20} color={colors.ink} />
            <Text variant="title">Recurrentes</Text>
          </Pressable>

          <Button
            label="Nuevo"
            variant="primary"
            onPress={() => setOpen(true)}
            icon={<Plus size={18} color={colors.onPrimary} />}
          />
        </View>

        {items.map((item) => (
          <Card key={item.id} style={{ gap: spacing.sm }}>
            <View style={styles.rowBetween}>
              <View style={[styles.row, { gap: spacing.sm, flex: 1 }]}>
                <Repeat size={18} weight="duotone" color={colors.primary} />
                <View>
                  <Text variant="heading">{item.title}</Text>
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
        ))}
      </ScrollView>

      <Sheet visible={open} onClose={() => setOpen(false)}>
        <View style={{ gap: spacing.md }}>
          <Text variant="heading">Nuevo movimiento recurrente</Text>
          <TextField
            label="Nombre"
            placeholder="Ej: Arriendo, Internet"
            value={title}
            onChangeText={setTitle}
          />
          <TextField
            label="Monto"
            placeholder="800000"
            keyboardType="number-pad"
            value={amountStr}
            onChangeText={(t) => setAmountStr(t.replaceAll(/\D/g, '').slice(0, 12))}
          />
          <View style={[styles.chipsWrap, { gap: spacing.xs }]}>
            {(['daily', 'weekly', 'biweekly', 'monthly'] as const).map((c) => (
              <Chip
                key={c}
                label={CADENCE_LABELS[c]}
                selected={cadence === c}
                onPress={() => setCadence(c)}
              />
            ))}
          </View>
          <Button
            label="Guardar recurrente"
            variant="primary"
            disabled={!title.trim() || (Number(amountStr) || 0) <= 0}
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
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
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
