import { router } from 'expo-router';
import { LockKey, ShieldWarning } from 'phosphor-react-native';
import React from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useLock } from '@/features/lock/useLock';
import { es } from '@/i18n/es';
import { useTheme } from '@/theme';
import { Button, Card, ProgressBar, TerracotaBackdrop, Text } from '@/ui';

export default function OnboardingLockStep() {
  const { colors, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const lockStatus = useLock((s) => s.status);
  const enableDeviceLock = useLock((s) => s.enableDeviceLock);
  const continueWithoutLock = useLock((s) => s.continueWithoutLock);

  const noDeviceLock = lockStatus === 'no-device-lock';

  const handleEnable = async () => {
    await enableDeviceLock();
    router.push('/(onboarding)/categorias');
  };

  const handleSkip = () => {
    continueWithoutLock();
    router.push('/(onboarding)/categorias');
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      <TerracotaBackdrop />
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
            <ProgressBar progress={1 / 3} height={6} />
            <Text variant="caption" color="inkMuted">
              {es.onboarding.stepOf(1, 3)}
            </Text>
          </View>

          <Text variant="title">
            {noDeviceLock ? es.onboarding.lock.noDeviceTitle : es.onboarding.lock.title}
          </Text>
          <Text variant="body" color="inkMuted">
            {noDeviceLock ? es.onboarding.lock.noDeviceBody : es.onboarding.lock.subtitle}
          </Text>

          <Card style={{ gap: spacing.sm, marginTop: spacing.sm }}>
            <View style={[styles.cardHeader, { gap: spacing.sm }]}>
              {noDeviceLock ? (
                <ShieldWarning size={22} weight="duotone" color={colors.warning} />
              ) : (
                <LockKey size={22} weight="duotone" color={colors.primary} />
              )}
              <Text variant="heading">{es.onboarding.lock.cardTitle}</Text>
            </View>
            <Text variant="body" color="inkMuted">
              {es.onboarding.lock.cardBody}
            </Text>
          </Card>
        </View>

        <View style={{ gap: spacing.sm }}>
          {noDeviceLock ? (
            <Button
              label={es.onboarding.lock.openSettingsBtn}
              variant="primary"
              size="lg"
              onPress={() => void Linking.openSettings()}
            />
          ) : (
            <Button
              label={es.onboarding.lock.enableBtn}
              variant="primary"
              size="lg"
              onPress={() => void handleEnable()}
            />
          )}
          <Button label={es.onboarding.lock.skipBtn} variant="ghost" size="md" onPress={handleSkip} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    justifyContent: 'space-between',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
