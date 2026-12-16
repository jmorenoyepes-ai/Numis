import { formatCOP } from '@numis/shared';
import { router } from 'expo-router';
import { ArrowLeft, PiggyBank } from 'phosphor-react-native';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useRoundupPreview, type RoundupMode } from '@/features/smart/useSmartPreview';
import { useTheme } from '@/theme';
import { Card, Chip, TerracotaBackdrop, Text } from '@/ui';

export default function RoundupScreen() {
  const { colors, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const { mode, setMode, step, setStep } = useRoundupPreview();

  const sampleExpense = 3200;
  const rounded = Math.ceil(sampleExpense / step) * step;
  const diff = rounded - sampleExpense;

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
          <Text variant="title">Redondeo a la meta</Text>
        </Pressable>

        <Card style={{ gap: spacing.sm }}>
          <View style={[styles.row, { gap: spacing.sm }]}>
            <PiggyBank size={22} weight="duotone" color={colors.primary} />
            <Text variant="heading">Ahorra sin sentirlo</Text>
          </View>
          <Text variant="body" color="inkMuted">
            Cada vez que anotes un gasto, podemos enviar los pesos que sobran hasta el siguiente múltiplo directo a tu meta.
          </Text>
        </Card>

        <Card style={{ gap: spacing.sm }}>
          <Text variant="label" color="inkMuted">
            Modo de redondeo
          </Text>
          <View style={[styles.chipsWrap, { gap: spacing.xs }]}>
            {(
              [
                ['ask', 'Preguntar cada vez'],
                ['auto', 'Automático'],
                ['off', 'Apagado'],
              ] as const satisfies readonly (readonly [RoundupMode, string])[]
            ).map(([key, label]) => (
              <Chip
                key={key}
                label={label}
                selected={mode === key}
                onPress={() => setMode(key)}
              />
            ))}
          </View>
        </Card>

        <Card style={{ gap: spacing.sm }}>
          <Text variant="label" color="inkMuted">
            Redondear al múltiplo de
          </Text>
          <View style={[styles.chipsWrap, { gap: spacing.xs }]}>
            {([500, 1000, 5000] as const).map((val) => (
              <Chip
                key={val}
                label={formatCOP(val)}
                selected={step === val}
                onPress={() => setStep(val)}
              />
            ))}
          </View>
        </Card>

        <Card style={{ gap: spacing.xs, backgroundColor: colors.incomeSoft }}>
          <Text variant="label" color="income">
            Ejemplo en vivo
          </Text>
          <Text variant="body" color="income" tabularNums>
            Gastas {formatCOP(sampleExpense)} → sube a {formatCOP(rounded)} y ahorras{' '}
            {formatCOP(diff)} para tu meta.
          </Text>
        </Card>
      </ScrollView>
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
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
});
