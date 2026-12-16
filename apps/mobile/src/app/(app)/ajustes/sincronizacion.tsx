import { router } from 'expo-router';
import { ArrowLeft, ArrowsClockwise, CheckCircle, WarningCircle } from 'phosphor-react-native';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { es } from '@/i18n/es';
import { useSync } from '@/sync/useSync';
import { useTheme } from '@/theme';
import { Button, Card, TerracotaBackdrop, Text } from '@/ui';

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
        <Pressable
          onPress={() => router.back()}
          hitSlop={10}
          style={[styles.backBtn, { gap: spacing.xs }]}
        >
          <ArrowLeft size={20} color={colors.ink} />
          <Text variant="title">{es.settings.sync.title}</Text>
        </Pressable>

        <Card style={{ gap: spacing.md }}>
          <View style={[styles.statusRow, { gap: spacing.sm }]}>
            {status === 'needs-login' || errors.length > 0 ? (
              <WarningCircle size={22} weight="duotone" color={colors.warning} />
            ) : (
              <CheckCircle size={22} weight="duotone" color={colors.income} />
            )}
            <Text variant="heading">{statusText}</Text>
          </View>

          <View style={styles.metaRow}>
            <Text variant="body" color="inkMuted">
              {es.settings.sync.pendingLabel}
            </Text>
            <Text variant="label" tabularNums>
              {pending}
            </Text>
          </View>

          <View style={styles.metaRow}>
            <Text variant="body" color="inkMuted">
              {es.settings.sync.lastSyncLabel}
            </Text>
            <Text variant="caption" color="inkMuted">
              {lastSyncAt ? new Date(lastSyncAt).toLocaleString() : es.settings.sync.neverSynced}
            </Text>
          </View>

          <Button
            label={es.settings.sync.syncNowBtn}
            variant="primary"
            disabled={status === 'syncing'}
            onPress={() => void syncNow()}
            icon={<ArrowsClockwise size={18} color={colors.onPrimary} />}
          />
        </Card>

        {errors.length > 0 ? (
          <Card style={{ gap: spacing.sm }}>
            <Text variant="label" color="danger">
              {es.settings.sync.errorsTitle}
            </Text>
            {errors.map((err, idx) => (
              <Text key={`${err.row_id}-${idx}`} variant="caption" color="inkMuted">
                • {err.table_name}: {err.reason}
              </Text>
            ))}
          </Card>
        ) : null}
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
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
