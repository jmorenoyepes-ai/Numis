import { router } from 'expo-router';
import { ArrowLeft, Bell, Target } from 'phosphor-react-native';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useNotificationPrefs } from '@/features/notifications/hooks';
import { useTheme } from '@/theme';
import { Card, Chip, Skeleton, TerracotaBackdrop, Text } from '@/ui';

const REMINDER_TIMES = [
  { label: 'Apagado', value: null },
  { label: '7:00 p. m.', value: '19:00' },
  { label: '8:00 p. m.', value: '20:00' },
  { label: '9:00 p. m.', value: '21:00' },
] as const;

export default function NotificationsSettingsScreen() {
  const { colors, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const { ready, goals, reminderTime, setEnabled, setReminderTime } = useNotificationPrefs();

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
          <Text variant="title">Notificaciones</Text>
        </Pressable>

        {!ready ? (
          <Card style={{ gap: spacing.sm }}>
            <Skeleton height={64} />
            <Skeleton height={64} />
          </Card>
        ) : (
          <>
            <Card style={{ gap: spacing.sm }}>
              <View style={[styles.row, { gap: spacing.sm }]}>
                <Bell size={20} weight="duotone" color={colors.primary} />
                <View style={styles.flexOne}>
                  <Text variant="heading">Recordatorio diario</Text>
                  <Text variant="caption" color="inkMuted">
                    &ldquo;¿Ya anotaste lo de hoy?&rdquo; Solo avisa si no has registrado nada ese día.
                  </Text>
                </View>
              </View>

              <View style={[styles.chipsWrap, { gap: spacing.xs }]}>
                {REMINDER_TIMES.map((opt) => (
                  <Chip
                    key={opt.label}
                    label={opt.label}
                    selected={reminderTime === opt.value}
                    onPress={() => setReminderTime(opt.value)}
                  />
                ))}
              </View>
            </Card>

            <Card style={{ gap: spacing.sm }}>
              <View style={[styles.row, { gap: spacing.sm }]}>
                <Target size={20} weight="duotone" color={colors.primary} />
                <View style={styles.flexOne}>
                  <Text variant="heading">Avisos de metas</Text>
                  <Text variant="caption" color="inkMuted">
                    Te avisamos 7 días antes de la fecha límite, si se vence o cuando la cumplas.
                  </Text>
                </View>
              </View>

              <View style={[styles.chipsWrap, { gap: spacing.xs }]}>
                <Chip
                  label="Activados"
                  selected={goals}
                  onPress={() => setEnabled('goals', true)}
                />
                <Chip
                  label="Silenciados"
                  selected={!goals}
                  onPress={() => setEnabled('goals', false)}
                />
              </View>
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
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  flexOne: {
    flex: 1,
    gap: 2,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
});
