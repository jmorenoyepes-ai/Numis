import { router } from 'expo-router';
import { ArrowLeft, SignOut } from 'phosphor-react-native';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSession } from '@/features/auth/useSession';
import { useLock } from '@/features/lock/useLock';
import { usePrivacySettings } from '@/features/pocketMode/hooks';
import { es } from '@/i18n/es';
import type { RelockAfter } from '@/repos/deviceSettings';
import { useTheme } from '@/theme';
import { Button, Card, Chip, Sheet, TerracotaBackdrop, Text } from '@/ui';

export default function SecuritySettingsScreen() {
  const { colors, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const profile = useSession((s) => s.profile);
  const signOut = useSession((s) => s.signOut);
  const relockAfter = useLock((s) => s.relockAfter);
  const setRelockAfter = useLock((s) => s.setRelockAfter);
  const { pocketMode, hideAmounts, setPocketMode, setHideAmounts } = usePrivacySettings();

  const [pendingCount, setPendingCount] = useState<number | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  const relockOptions: readonly { value: RelockAfter; label: string }[] = [
    { value: 0, label: es.settings.security.relockImmediate },
    { value: 30, label: '30 segundos' },
    { value: 60, label: es.settings.security.relock1m },
    { value: 300, label: es.settings.security.relock5m },
  ];

  const handleSignOut = async (force = false) => {
    setSigningOut(true);
    try {
      const res = await signOut({ force });
      if (!res.ok) {
        setPendingCount(res.pending);
        return;
      }
      setPendingCount(null);
      router.replace('/(auth)');
    } finally {
      setSigningOut(false);
    }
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
        <Pressable
          onPress={() => router.back()}
          hitSlop={10}
          style={[styles.backBtn, { gap: spacing.xs }]}
        >
          <ArrowLeft size={20} color={colors.ink} />
          <Text variant="title">{es.settings.security.title}</Text>
        </Pressable>

        {profile ? (
          <Card style={{ gap: 4 }}>
            <Text variant="heading">{profile.display_name}</Text>
            <Text variant="caption" color="inkMuted">
              @{profile.username}
            </Text>
          </Card>
        ) : null}

        <Card style={{ gap: spacing.sm }}>
          <Text variant="label" color="inkMuted">
            {es.settings.security.relockLabel}
          </Text>
          <View style={[styles.chipsWrap, { gap: spacing.xs }]}>
            {relockOptions.map((opt) => (
              <Chip
                key={opt.value}
                label={opt.label}
                selected={relockAfter === opt.value}
                onPress={() => setRelockAfter(opt.value)}
              />
            ))}
          </View>
        </Card>

        <Card style={{ gap: spacing.sm }}>
          <Text variant="label" color="inkMuted">
            Privacidad rápida
          </Text>
          <View style={[styles.chipsWrap, { gap: spacing.xs }]}>
            <Chip
              label="Modo bolsillo"
              selected={Boolean(pocketMode)}
              onPress={() => setPocketMode(!pocketMode)}
            />
            <Chip
              label="Ocultar montos al abrir"
              selected={Boolean(hideAmounts)}
              onPress={() => setHideAmounts(!hideAmounts)}
            />
          </View>
        </Card>

        <Button
          label={es.settings.security.signOutBtn}
          variant="secondary"
          disabled={signingOut}
          onPress={() => void handleSignOut(false)}
          icon={<SignOut size={18} color={colors.danger} />}
        />
      </ScrollView>

      <Sheet visible={pendingCount !== null} onClose={() => setPendingCount(null)}>
        <View style={{ gap: spacing.md }}>
          <Text variant="heading">{es.settings.security.pendingWarningTitle}</Text>
          <Text variant="body" color="inkMuted">
            {es.settings.security.pendingWarningBody(pendingCount ?? 0)}
          </Text>
          <Button
            label={es.settings.security.signOutForceBtn}
            variant="primary"
            disabled={signingOut}
            onPress={() => void handleSignOut(true)}
          />
          <Button
            label={es.settings.security.cancelBtn}
            variant="ghost"
            onPress={() => setPendingCount(null)}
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
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
});
