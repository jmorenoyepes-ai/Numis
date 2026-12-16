import { router } from 'expo-router';
import { ArrowsClockwise, CheckCircle, WarningCircle } from 'phosphor-react-native';
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { es } from '@/i18n/es';
import { useSync } from '@/sync/useSync';
import { useTheme } from '@/theme';
import {
  Button,
  Card,
  ErrorState,
  ListRow,
  ScreenHeader,
  TerracotaBackdrop,
  Text,
} from '@/ui';

export default function SyncScreen() {
  const { colors, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const { status, pending, errors, lastSyncAt, syncNow } = useSync();

  const statusText =
    status === 'syncing'
      ? es.settings.sync.statusSyncing
      : status === 'waiting'
        ? es.settings.sync.statusWaiting
        : status === 'needs-login'
          ? es.settings.sync.statusNeedsLogin
          : es.settings.sync.statusIdle;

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
        <ScreenHeader title={es.settings.sync.title} onBack={() => router.back()} />

        <Card style={{ gap: spacing.md }}>
          <View style={[styles.statusRow, { gap: spacing.sm }]}>
            {status === 'needs-login' || errors.length > 0 ? (
              <WarningCircle size={22} weight="duotone" color={colors.warning} />
            ) : (
              <CheckCircle size={22} weight="duotone" color={colors.income} />
            )}
            <Text variant="heading">{statusText}</Text>
          </View>

          <ListRow
            title={es.settings.sync.pendingLabel}
            right={
              <Text variant="label" tabularNums>
                {pending}
              </Text>
            }
          />
          <ListRow
            title={es.settings.sync.lastSyncLabel}
            right={
              <Text variant="caption" color="inkMuted">
                {lastSyncAt ? new Date(lastSyncAt).toLocaleString() : es.settings.sync.neverSynced}
              </Text>
            }
          />

          <Button
            label={es.settings.sync.syncNowBtn}
            size="lg"
            variant="primary"
            loading={status === 'syncing'}
            onPress={() => void syncNow()}
            icon={<ArrowsClockwise size={18} color={colors.onPrimary} />}
          />
        </Card>

        {errors.length > 0 ? (
          <ErrorState
            message={`Hay ${errors.length} elemento(s) con problemas al sincronizar. Inténtalo de nuevo en un momento.`}
            retryLabel="Reintentar ahora"
            onRetry={() => void syncNow()}
          />
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
