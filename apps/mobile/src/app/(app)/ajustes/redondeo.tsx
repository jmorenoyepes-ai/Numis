import { formatCOP, type RoundupMode, type RoundupStep } from '@numis/shared';
import { router } from 'expo-router';
import { PiggyBank, Target } from 'phosphor-react-native';
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useGoals } from '@/features/goals/hooks';
import { useSmartPrefs } from '@/features/smart/hooks';
import { useTheme } from '@/theme';
import {
  Button,
  Card,
  Chip,
  ScreenHeader,
  Skeleton,
  TerracotaBackdrop,
  Text,
} from '@/ui';

export default function RoundupScreen() {
  const { colors, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const { roundup, ready, setRoundup } = useSmartPrefs();
  const goalsOverview = useGoals();

  const activeGoals = (goalsOverview?.goals ?? []).filter((g) => g.status === 'active');
  const currentMode: RoundupMode = roundup?.mode ?? 'off';
  const currentStep: RoundupStep = roundup?.step ?? 1000;
  const currentGoalId = roundup?.goalId ?? activeGoals[0]?.id ?? null;

  const sampleExpense = 3200;
  const rounded = Math.ceil(sampleExpense / currentStep) * currentStep;
  const diff = rounded - sampleExpense;

  const updateRoundup = (patch: {
    mode?: RoundupMode;
    step?: RoundupStep;
    goalId?: string | null;
  }) => {
    const nextGoal = patch.goalId !== undefined ? patch.goalId : currentGoalId;
    const nextMode = patch.mode ?? currentMode;
    const nextStep = patch.step ?? currentStep;
    setRoundup({
      mode: nextGoal ? nextMode : 'off',
      step: nextStep,
      goalId: nextGoal,
    });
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
        <ScreenHeader title="Redondeo a la meta" onBack={() => router.back()} />

        <Card style={{ gap: spacing.sm }}>
          <View style={[styles.row, { gap: spacing.sm }]}>
            <PiggyBank size={22} weight="duotone" color={colors.primary} />
            <Text variant="heading">Ahorra sin sentirlo</Text>
          </View>
          <Text variant="body" color="inkMuted">
            Cada vez que anotes un gasto, podemos enviar los pesos que sobran hasta el siguiente múltiplo directo a tu meta.
          </Text>
        </Card>

        {!ready ? (
          <Card style={{ gap: spacing.sm }}>
            <Skeleton height={44} />
            <Skeleton height={44} />
          </Card>
        ) : (
          <>
            <Card style={{ gap: spacing.sm }}>
              <Text variant="label" color="inkMuted">
                Meta destino
              </Text>
              {activeGoals.length === 0 ? (
                <View style={{ gap: spacing.sm }}>
                  <View style={[styles.row, { gap: spacing.xs }]}>
                    <Target size={16} color={colors.inkMuted} />
                    <Text variant="body" color="inkMuted">
                      Crea una meta activa para poder activar el redondeo.
                    </Text>
                  </View>
                  <Button
                    label="Ir a Metas"
                    size="sm"
                    variant="secondary"
                    onPress={() => router.push('/(app)/metas' as never)}
                  />
                </View>
              ) : (
                <View style={[styles.chipsWrap, { gap: spacing.xs }]}>
                  {activeGoals.map((g) => (
                    <Chip
                      key={g.id}
                      label={g.name}
                      selected={g.id === currentGoalId}
                      onPress={() => updateRoundup({ goalId: g.id })}
                    />
                  ))}
                </View>
              )}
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
                    selected={currentMode === key}
                    onPress={() => updateRoundup({ mode: key })}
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
                    selected={currentStep === val}
                    onPress={() => updateRoundup({ step: val })}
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
          </>
        )}
      </ScrollView>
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
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
});
