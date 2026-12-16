import { Target } from 'phosphor-react-native';
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { es } from '@/i18n/es';
import { useTheme } from '@/theme';
import { Card, TerracotaBackdrop, Text } from '@/ui';

export default function GoalsScreen() {
  const { colors, spacing } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      <TerracotaBackdrop />
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + spacing.lg,
          paddingBottom: insets.bottom + 110,
          paddingHorizontal: spacing.screen,
          gap: spacing.lg,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ gap: 4 }}>
          <Text variant="title">{es.goals.title}</Text>
          <Text variant="body" color="inkMuted">
            {es.goals.subtitle}
          </Text>
        </View>

        <Card style={{ gap: spacing.sm, alignItems: 'center', paddingVertical: spacing.xl }}>
          <Target size={32} weight="duotone" color={colors.primary} />
          <Text variant="body" color="inkMuted" style={styles.centered}>
            {es.goals.phaseNote}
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
  centered: {
    textAlign: 'center',
  },
});
