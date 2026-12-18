import { PRIVACY_POLICY_TITLE } from '@numis/shared';
import { router } from 'expo-router';
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PrivacyPolicyContent } from '@/features/legal/PrivacyPolicyContent';
import { useTheme } from '@/theme';
import { Button, ScreenHeader, TerracotaBackdrop } from '@/ui';

export default function SignupPrivacyPolicyScreen() {
  const { colors, spacing } = useTheme();
  const insets = useSafeAreaInsets();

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
        <ScreenHeader title={PRIVACY_POLICY_TITLE} onBack={() => router.back()} />
        <PrivacyPolicyContent />
        <Button label="Volver al registro" variant="secondary" onPress={() => router.back()} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
