import { router } from 'expo-router';
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useOnboardingDraft } from '@/features/onboarding/draft';
import { useOnboarding } from '@/features/transactions/hooks';
import { es } from '@/i18n/es';
import { SUGGESTED_CATEGORIES } from '@/repos/setup';
import { useTheme } from '@/theme';
import { AmountField, Button, Card, ProgressBar, TerracotaBackdrop, Text } from '@/ui';

export default function OnboardingInitialBalanceStep() {
  const { colors, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const selectedKeys = useOnboardingDraft((s) => s.selectedKeys);
  const resetDraft = useOnboardingDraft((s) => s.reset);
  const { finish } = useOnboarding();

  const [amount, setAmount] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const complete = (cash?: number) => {
    if (submitting) return;
    setSubmitting(true);
    try {
      const categories = SUGGESTED_CATEGORIES.filter((c) => selectedKeys.includes(c.key)).map(
        ({ kind, name, icon, color }) => ({ kind, name, icon, color }),
      );
      finish({ categories, cash });
      resetDraft();
      router.replace('/(app)' as never);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      <TerracotaBackdrop />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <View
          style={[
            styles.content,
            {
              paddingTop: insets.top + spacing.xl,
              paddingBottom: insets.bottom + spacing.xl,
              paddingHorizontal: spacing.screen,
            },
          ]}
        >
          <View style={{ gap: spacing.md }}>
            <View style={{ gap: spacing.xs }}>
              <ProgressBar progress={1} height={6} />
              <Text variant="caption" color="inkMuted">
                {es.onboarding.stepOf(3, 3)}
              </Text>
            </View>
            <Text variant="title">{es.onboarding.initialBalance.title}</Text>
            <Text variant="body" color="inkMuted">
              {es.onboarding.initialBalance.subtitle}
            </Text>

            <Card style={{ marginTop: spacing.sm }}>
              <AmountField
                label={es.onboarding.initialBalance.label}
                placeholder={es.onboarding.initialBalance.placeholder}
                value={amount}
                onChangeValue={setAmount}
              />
            </Card>
          </View>

          <View style={{ gap: spacing.sm }}>
            <Button
              label={es.onboarding.initialBalance.finishBtn}
              variant="primary"
              size="lg"
              loading={submitting}
              onPress={() => complete(amount > 0 ? amount : 0)}
            />
            <Button
              label={es.onboarding.initialBalance.laterBtn}
              variant="ghost"
              size="md"
              disabled={submitting}
              onPress={() => complete(undefined)}
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  content: {
    flex: 1,
    justifyContent: 'space-between',
  },
});
