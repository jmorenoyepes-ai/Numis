import * as Notifications from 'expo-notifications';
import { Bell, BugBeetle, ChartPieSlice, EnvelopeSimple, ShieldWarning, Target } from 'phosphor-react-native';
import React, { useEffect, useState } from 'react';
import { Linking, Platform, ScrollView, Switch, View, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useNotificationPrefs } from '@/features/notifications/hooks';
import { requestNotificationPermission } from '@/lib/notifications';
import { useTheme } from '@/theme';
import {
  Button,
  Card,
  Chip,
  ListRow,
  ScreenHeader,
  Sheet,
  Skeleton,
  TerracotaBackdrop,
  Text,
} from '@/ui';

const REMINDER_TIMES = [
  { label: 'Apagado', value: null },
  { label: '7:00 p. m.', value: '19:00' },
  { label: '8:00 p. m.', value: '20:00' },
  { label: '9:00 p. m.', value: '21:00' },
] as const;

export default function NotificationsSettingsScreen() {
  const { colors, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const { ready, goals, budgets, antWeekly, email, reminderTime, setEnabled, setReminderTime } =
    useNotificationPrefs();

  const [permStatus, setPermStatus] = useState<'granted' | 'denied' | 'undetermined'>('undetermined');
  const [preSheetVisible, setPreSheetVisible] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    void Notifications.getPermissionsAsync().then((res) => {
      if (res.granted) setPermStatus('granted');
      else if (!res.canAskAgain) setPermStatus('denied');
      else setPermStatus('undetermined');
    });
  }, []);

  const runWithPermission = (action: () => void) => {
    if (Platform.OS === 'web' || permStatus === 'granted') {
      action();
      return;
    }
    setPendingAction(() => action);
    setPreSheetVisible(true);
  };

  const handleConfirmPermission = async () => {
    setPreSheetVisible(false);
    if (Platform.OS !== 'web') {
      const granted = await requestNotificationPermission();
      if (granted) {
        setPermStatus('granted');
      } else {
        const res = await Notifications.getPermissionsAsync();
        if (!res.canAskAgain) setPermStatus('denied');
      }
    }
    pendingAction?.();
    setPendingAction(null);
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
        <ScreenHeader title="Notificaciones" />

        {permStatus === 'denied' ? (
          <Card style={{ gap: spacing.sm }}>
            <View style={[styles.row, { gap: spacing.sm }]}>
              <ShieldWarning size={20} weight="duotone" color={colors.warning} />
              <Text variant="heading">Permiso desactivado</Text>
            </View>
            <Text variant="body" color="inkMuted">
              Los avisos locales están bloqueados en tu teléfono. Actívalos para recibir recordatorios.
            </Text>
            <Button
              label="Abrir ajustes"
              variant="secondary"
              size="md"
              onPress={() => void Linking.openSettings()}
            />
          </Card>
        ) : null}

        {!ready ? (
          <Card style={{ gap: spacing.sm }}>
            <Skeleton height={64} />
            <Skeleton height={64} />
          </Card>
        ) : (
          <>
            <Card style={{ gap: spacing.sm }}>
              <ListRow
                title="Recordatorio diario"
                subtitle="“¿Ya anotaste lo de hoy? Toma 3 segundos” (solo si no has anotado)"
                left={<Bell size={20} weight="duotone" color={colors.primary} />}
              />
              <View style={[styles.chipsWrap, { gap: spacing.xs }]}>
                {REMINDER_TIMES.map((opt) => (
                  <Chip
                    key={opt.label}
                    label={opt.label}
                    selected={reminderTime === opt.value}
                    onPress={() => {
                      if (opt.value === null) {
                        setReminderTime(null);
                      } else {
                        runWithPermission(() => setReminderTime(opt.value));
                      }
                    }}
                  />
                ))}
              </View>
            </Card>

            <Card style={{ gap: spacing.xs }}>
              <ListRow
                title="Avisos de metas"
                subtitle="7 días antes de vencer, vencida y cumplida"
                left={<Target size={20} weight="duotone" color={colors.primary} />}
                right={
                  <Switch
                    value={goals}
                    trackColor={{ false: colors.surface2, true: colors.primary }}
                    onValueChange={(next) => {
                      if (next) runWithPermission(() => setEnabled('goals', true));
                      else setEnabled('goals', false);
                    }}
                  />
                }
              />

              <ListRow
                title="Presupuestos (80 % y 100 %)"
                subtitle="Aviso amable al acercarte al tope de una categoría"
                left={<ChartPieSlice size={20} weight="duotone" color={colors.primary} />}
                right={
                  <Switch
                    value={budgets}
                    trackColor={{ false: colors.surface2, true: colors.primary }}
                    onValueChange={(next) => {
                      if (next) runWithPermission(() => setEnabled('budgets', true));
                      else setEnabled('budgets', false);
                    }}
                  />
                }
              />

              <ListRow
                title="Resumen hormiga"
                subtitle="Domingos 7:00 p. m. · resumen semanal sin regañar"
                left={<BugBeetle size={20} weight="duotone" color={colors.warning} />}
                right={
                  <Switch
                    value={antWeekly}
                    trackColor={{ false: colors.surface2, true: colors.primary }}
                    onValueChange={(next) => {
                      if (next) runWithPermission(() => setEnabled('ant_weekly', true));
                      else setEnabled('ant_weekly', false);
                    }}
                  />
                }
              />
            </Card>

            {/* HU-91: the server emails incomes and recurring charges; no phone permission needed. */}
            <Card style={{ gap: spacing.xs }}>
              <ListRow
                title="Avisos por correo"
                subtitle="Ingresos, cobros y pagos recurrentes, y un recordatorio el día antes"
                left={<EnvelopeSimple size={20} weight="duotone" color={colors.primary} />}
                right={
                  <Switch
                    value={email}
                    trackColor={{ false: colors.surface2, true: colors.primary }}
                    onValueChange={(next) => setEnabled('email', next)}
                  />
                }
              />
            </Card>
          </>
        )}
      </ScrollView>

      <Sheet visible={preSheetVisible} onClose={() => setPreSheetVisible(false)}>
        <View style={{ gap: spacing.md }}>
          <Text variant="heading">Avisos locales en tu celular</Text>
          <Text variant="body" color="inkMuted">
            Numis usa notificaciones locales (sin internet) para recordarte anotar tus gastos, avisarte sobre tus metas y cuidar tus presupuestos. Nunca mostramos tus saldos en la pantalla bloqueada.
          </Text>
          <Button
            label="Continuar y activar"
            variant="primary"
            size="lg"
            onPress={() => void handleConfirmPermission()}
          />
          <Button
            label="Ahora no"
            variant="ghost"
            size="md"
            onPress={() => setPreSheetVisible(false)}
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
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
});
