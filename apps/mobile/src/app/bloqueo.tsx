import { Fingerprint } from 'phosphor-react-native';
import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSession } from '@/features/auth/useSession';
import { useLock } from '@/features/lock/useLock';
import { es } from '@/i18n/es';
import { useTheme } from '@/theme';
import { Button, NumisLogo, TerracotaBackdrop, Text } from '@/ui';

export default function LockScreen() {
  const { colors, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const profile = useSession((s) => s.profile);
  const unlock = useLock((s) => s.unlock);
  const lockStatus = useLock((s) => s.status);

  const [unlocking, setUnlocking] = useState(false);
  const [failed, setFailed] = useState(false);

  const firstName = profile?.display_name?.trim().split(' ')[0];
  const greeting = firstName ? es.lock.greeting(firstName) : 'Hola de nuevo';

  const attemptUnlock = async () => {
    setFailed(false);
    setUnlocking(true);
    await unlock();
    setUnlocking(false);
    if (useLock.getState().status === 'locked') {
      setFailed(true);
    }
  };

  useEffect(() => {
    if (lockStatus === 'locked') {
      void unlock();
    }
  }, [lockStatus, unlock]);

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
            gap: spacing.lg,
          },
        ]}
      >
        <NumisLogo size={84} />

        <View style={[styles.textBlock, { gap: spacing.xs }]}>
          <Text variant="title" style={styles.centered}>
            {greeting}
          </Text>
          <Text variant="body" color="inkMuted" style={styles.centered}>
            {es.lock.subtitle}
          </Text>
          {failed ? (
            <Text variant="caption" color="danger" style={styles.centered}>
              No pudimos verificar tu huella o PIN. Intenta de nuevo.
            </Text>
          ) : null}
        </View>

        <View style={styles.buttonWrap}>
          <Button
            label={es.lock.unlockButton}
            variant="primary"
            size="lg"
            loading={unlocking}
            onPress={() => void attemptUnlock()}
            icon={<Fingerprint size={20} weight="regular" color={colors.onPrimary} />}
          />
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
    alignItems: 'center',
    justifyContent: 'center',
  },
  textBlock: {
    alignItems: 'center',
    maxWidth: 320,
  },
  centered: {
    textAlign: 'center',
  },
  buttonWrap: {
    width: '100%',
    maxWidth: 340,
    marginTop: 8,
  },
});
