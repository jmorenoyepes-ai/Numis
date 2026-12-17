import { router } from 'expo-router';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useOnboardingDraft } from '@/features/onboarding/draft';
import { es } from '@/i18n/es';
import { SUGGESTED_CATEGORIES } from '@/repos/setup';
import { useTheme } from '@/theme';
import {
  Button,
  Card,
  CategoryIcon,
  Chip,
  ProgressBar,
  ScreenHeader,
  TerracotaBackdrop,
  Text,
  resolveCategoryPair,
} from '@/ui';

export default function OnboardingCategoriesStep() {
  const { colors, isDark, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const selectedKeys = useOnboardingDraft((s) => s.selectedKeys);
  const toggleKey = useOnboardingDraft((s) => s.toggleKey);
  const [error, setError] = useState<string | null>(null);

  const expenses = SUGGESTED_CATEGORIES.filter((c) => c.kind === 'expense');
  const incomes = SUGGESTED_CATEGORIES.filter((c) => c.kind === 'income');

  const handleContinue = () => {
    if (selectedKeys.length === 0) {
      setError(es.onboarding.categories.minOneError);
      return;
    }
    setError(null);
    router.push('/(onboarding)/saldo-inicial');
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      <TerracotaBackdrop />
      <ScrollView
        contentContainerStyle={{
          width: '100%',
          maxWidth: 520,
          alignSelf: 'center',
          paddingTop: insets.top + spacing.xl,
          paddingBottom: Math.max(insets.bottom, spacing.xl) + spacing.lg,
          paddingHorizontal: spacing.screen,
          gap: spacing.lg,
        }}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          title={es.onboarding.categories.title}
          onBack={() =>
            router.canGoBack() ? router.back() : router.replace('/(onboarding)' as never)
          }
        />
        <View style={{ gap: spacing.xs }}>
          <ProgressBar progress={2 / 3} height={6} />
          <Text variant="caption" color="inkMuted">
            {es.onboarding.stepOf(2, 3)}
          </Text>
          <Text variant="body" color="inkMuted">
            {es.onboarding.categories.subtitle}
          </Text>
          <Text variant="caption" color="primary">
            Siempre tendrás &quot;Otros&quot; y &quot;Otros ingresos&quot;, para lo que no encaje.
          </Text>
        </View>

        <Card style={{ gap: spacing.md }}>
          <Text variant="label" color="inkMuted">
            {es.onboarding.categories.expensesGroup}
          </Text>
          <View style={[styles.chipsWrap, { gap: spacing.sm }]}>
            {expenses.map((cat) => {
              const selected = selectedKeys.includes(cat.key);
              const pair = resolveCategoryPair(cat.color, isDark);
              return (
                <Chip
                  key={cat.key}
                  label={cat.name}
                  selected={selected}
                  onPress={() => {
                    setError(null);
                    toggleKey(cat.key);
                  }}
                  icon={
                    <CategoryIcon
                      name={cat.icon}
                      size={16}
                      color={selected ? colors.primary : pair.fg}
                    />
                  }
                />
              );
            })}
          </View>
        </Card>

        <Card style={{ gap: spacing.md }}>
          <Text variant="label" color="inkMuted">
            {es.onboarding.categories.incomeGroup}
          </Text>
          <View style={[styles.chipsWrap, { gap: spacing.sm }]}>
            {incomes.map((cat) => {
              const selected = selectedKeys.includes(cat.key);
              const pair = resolveCategoryPair(cat.color, isDark);
              return (
                <Chip
                  key={cat.key}
                  label={cat.name}
                  selected={selected}
                  onPress={() => {
                    setError(null);
                    toggleKey(cat.key);
                  }}
                  icon={
                    <CategoryIcon
                      name={cat.icon}
                      size={16}
                      color={selected ? colors.primary : pair.fg}
                    />
                  }
                />
              );
            })}
          </View>
        </Card>

        {error ? (
          <Text variant="label" color="danger">
            {error}
          </Text>
        ) : null}

        <Button
          label={es.onboarding.categories.continueBtn}
          variant="primary"
          size="lg"
          onPress={handleContinue}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
});
