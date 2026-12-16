import { formatCOP } from '@numis/shared';
import { router } from 'expo-router';
import { ArrowLeft, Plus, Warning } from 'phosphor-react-native';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useBudgetsPreview } from '@/features/smart/useSmartPreview';
import { useTheme } from '@/theme';
import { Button, Card, Chip, Sheet, TerracotaBackdrop, Text, TextField } from '@/ui';

export default function BudgetsScreen() {
  const { colors, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const { items, addBudget } = useBudgetsPreview();

  const [open, setOpen] = useState(false);
  const [categoryName, setCategoryName] = useState('');
  const [limitStr, setLimitStr] = useState('');
  const [period, setPeriod] = useState<'weekly' | 'monthly'>('monthly');

  const handleCreate = () => {
    const limit = Number(limitStr.replaceAll(/\D/g, '')) || 0;
    if (!categoryName.trim() || limit <= 0) return;
    addBudget({ categoryName: categoryName.trim(), limit, period });
    setCategoryName('');
    setLimitStr('');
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
            <Text variant="title">Presupuestos</Text>
          </Pressable>

          <Button
            label="Nuevo"
            variant="primary"
            onPress={() => setOpen(true)}
            icon={<Plus size={18} color={colors.onPrimary} />}
          />
        </View>

        {items.map((item) => {
          const ratio = item.limit > 0 ? item.spent / item.limit : 0;
          const pct = Math.round(ratio * 100);
          const barPct = Math.min(100, pct);
          const exceeded = pct >= 100;
          const nearLimit = pct >= 80 && !exceeded;

          return (
            <Card key={item.id} style={{ gap: spacing.sm }}>
              <View style={styles.rowBetween}>
                <View>
                  <Text variant="heading">{item.categoryName}</Text>
                  <Text variant="caption" color="inkMuted">
                    {item.period === 'monthly' ? 'Mensual' : 'Semanal'}
                  </Text>
                </View>
                <Text
                  variant="label"
                  color={exceeded ? 'danger' : nearLimit ? 'warning' : 'ink'}
                  tabularNums
                >
                  {pct}%
                </Text>
              </View>

              <View style={[styles.track, { backgroundColor: colors.surface2 }]}>
                <View
                  style={[
                    styles.fill,
                    {
                      width: `${barPct}%`,
                      backgroundColor: exceeded
                        ? colors.danger
                        : nearLimit
                          ? colors.warning
                          : colors.primary,
                    },
                  ]}
                />
              </View>

              <Text variant="caption" color="inkMuted" tabularNums>
                {formatCOP(item.spent)} de {formatCOP(item.limit)}
              </Text>

              {exceeded ? (
                <View style={[styles.alertRow, { gap: 6 }]}>
                  <Warning size={15} weight="duotone" color={colors.danger} />
                  <Text variant="caption" color="danger">
                    Te pasaste {formatCOP(item.spent - item.limit)} en {item.categoryName}. Tranqui, el otro mes se ajusta.
                  </Text>
                </View>
              ) : nearLimit ? (
                <View style={[styles.alertRow, { gap: 6 }]}>
                  <Warning size={15} weight="duotone" color={colors.warning} />
                  <Text variant="caption" color="warning">
                    Pilas: ya vas en el {pct}% de lo de {item.categoryName}.
                  </Text>
                </View>
              ) : null}
            </Card>
          );
        })}
      </ScrollView>

      <Sheet visible={open} onClose={() => setOpen(false)}>
        <View style={{ gap: spacing.md }}>
          <Text variant="heading">Nuevo presupuesto</Text>
          <TextField
            label="Categoría"
            placeholder="Ej: Comida, Transporte"
            value={categoryName}
            onChangeText={setCategoryName}
          />
          <TextField
            label="Tope"
            placeholder="300000"
            keyboardType="number-pad"
            value={limitStr}
            onChangeText={(t) => setLimitStr(t.replaceAll(/\D/g, '').slice(0, 12))}
          />
          <View style={[styles.row, { gap: spacing.xs }]}>
            <Chip
              label="Mensual"
              selected={period === 'monthly'}
              onPress={() => setPeriod('monthly')}
            />
            <Chip
              label="Semanal"
              selected={period === 'weekly'}
              onPress={() => setPeriod('weekly')}
            />
          </View>
          <Button
            label="Guardar presupuesto"
            variant="primary"
            disabled={!categoryName.trim() || (Number(limitStr) || 0) <= 0}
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
  track: {
    height: 8,
    borderRadius: 999,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 999,
  },
  alertRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
