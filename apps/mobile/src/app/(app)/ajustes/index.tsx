import { router } from 'expo-router';
import {
  ArrowsClockwise,
  Bell,
  ChatCircleDots,
  ChartPieSlice,
  DownloadSimple,
  LockKey,
  PiggyBank,
  QrCode,
  Repeat,
  ShieldCheck,
  SignOut,
  Star,
  Tag,
  UserCircle,
  UserGear,
  Wallet,
} from 'phosphor-react-native';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSession } from '@/features/auth/useSession';
import { es } from '@/i18n/es';
import { useSync } from '@/sync/useSync';
import { useTheme, type ThemeMode } from '@/theme';
import {
  Button,
  Card,
  ListRow,
  ScreenHeader,
  SegmentedControl,
  Sheet,
  TerracotaBackdrop,
  Text,
} from '@/ui';

export default function SettingsIndexScreen() {
  const { colors, mode, setMode, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const profile = useSession((s) => s.profile);
  const signOut = useSession((s) => s.signOut);
  const pending = useSync((s) => s.pending);

  const [pendingCount, setPendingCount] = useState<number | null>(null);
  const [signingOut, setSigningOut] = useState(false);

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
        <ScreenHeader title={es.settings.title} onBack={() => router.back()} />

        {/* Profile card */}
        <Card style={{ paddingVertical: spacing.xs }}>
          <ListRow
            left={<UserCircle size={24} weight="duotone" color={colors.primary} />}
            title={profile?.display_name ?? 'Tu perfil'}
            subtitle={profile ? `@${profile.username}` : 'Nombre y avatar'}
            showChevron
            onPress={() => router.push('/(app)/ajustes/perfil' as never)}
          />
        </Card>

        {/* HU-90: second way into the assistant, besides the chat button on Inicio. */}
        <Card style={{ paddingVertical: spacing.xs }}>
          <ListRow
            left={<ChatCircleDots size={22} weight="duotone" color={colors.primary} />}
            title="Pregúntale a Numis"
            subtitle="Respuestas sobre tu plata, sin internet"
            showChevron
            onPress={() => router.push('/(app)/asistente' as never)}
          />
          <ListRow
            left={<QrCode size={22} weight="duotone" color={colors.primary} />}
            title="Vincular dispositivo"
            subtitle="Abre tu sesión en la web con un QR"
            showChevron
            onPress={() => router.push('/(app)/ajustes/vincular' as never)}
          />
        </Card>

        {/* Theme */}
        <Card style={{ gap: spacing.sm }}>
          <Text variant="label" color="inkMuted">
            {es.settings.themeSection}
          </Text>
          <SegmentedControl<ThemeMode>
            options={[
              { value: 'light', label: es.settings.themeLight },
              { value: 'dark', label: es.settings.themeDark },
              { value: 'system', label: es.settings.themeSystem },
            ]}
            value={mode}
            onChange={setMode}
          />
        </Card>

        {/* Group 1: Mi plata */}
        <View style={{ gap: spacing.xs }}>
          <Text variant="label" color="inkMuted" style={styles.sectionLabel}>
            Mi plata
          </Text>
          <Card style={{ gap: spacing.xs, paddingVertical: spacing.xs }}>
            <ListRow
              left={<Wallet size={20} weight="duotone" color={colors.primary} />}
              title={es.settings.pocketsItem}
              showChevron
              onPress={() => router.push('/(app)/ajustes/bolsillos' as never)}
            />
            <ListRow
              left={<Tag size={20} weight="duotone" color={colors.primary} />}
              title={es.settings.categoriesItem}
              showChevron
              onPress={() => router.push('/(app)/ajustes/categorias' as never)}
            />
            <ListRow
              left={<Star size={20} weight="duotone" color={colors.primary} />}
              title="Favoritos"
              showChevron
              onPress={() => router.push('/(app)/ajustes/favoritos' as never)}
            />
            <ListRow
              left={<ChartPieSlice size={20} weight="duotone" color={colors.primary} />}
              title="Presupuestos"
              showChevron
              onPress={() => router.push('/(app)/ajustes/presupuestos' as never)}
            />
            <ListRow
              left={<Repeat size={20} weight="duotone" color={colors.primary} />}
              title="Recurrentes"
              showChevron
              onPress={() => router.push('/(app)/ajustes/recurrentes' as never)}
            />
            <ListRow
              left={<PiggyBank size={20} weight="duotone" color={colors.primary} />}
              title="Redondeo a la meta"
              showChevron
              onPress={() => router.push('/(app)/ajustes/redondeo' as never)}
            />
            <ListRow
              left={<LockKey size={20} weight="duotone" color={colors.primary} />}
              title="Modo bolsillo"
              showChevron
              onPress={() => router.push('/bolsillo/registro' as never)}
            />
          </Card>
        </View>

        {/* Group 2: Automatización */}
        <View style={{ gap: spacing.xs }}>
          <Text variant="label" color="inkMuted" style={styles.sectionLabel}>
            Automatización
          </Text>
          <Card style={{ gap: spacing.xs, paddingVertical: spacing.xs }}>
            <ListRow
              left={<Bell size={20} weight="duotone" color={colors.primary} />}
              title="Notificaciones"
              showChevron
              onPress={() => router.push('/(app)/ajustes/notificaciones' as never)}
            />
            <ListRow
              left={<ArrowsClockwise size={20} weight="duotone" color={colors.primary} />}
              title={es.settings.syncItem}
              right={
                pending > 0 ? (
                  <Text variant="micro" color="primary" tabularNums>
                    {pending}
                  </Text>
                ) : undefined
              }
              showChevron
              onPress={() => router.push('/(app)/ajustes/sincronizacion' as never)}
            />
          </Card>
        </View>

        {/* Group 3: Seguridad y datos */}
        <View style={{ gap: spacing.xs }}>
          <Text variant="label" color="inkMuted" style={styles.sectionLabel}>
            Seguridad y datos
          </Text>
          <Card style={{ gap: spacing.xs, paddingVertical: spacing.xs }}>
            <ListRow
              left={<ShieldCheck size={20} weight="duotone" color={colors.primary} />}
              title={es.settings.securityItem}
              showChevron
              onPress={() => router.push('/(app)/ajustes/seguridad' as never)}
            />
            <ListRow
              left={<DownloadSimple size={20} weight="duotone" color={colors.primary} />}
              title="Exportar datos (CSV)"
              showChevron
              onPress={() => router.push('/(app)/ajustes/exportar' as never)}
            />
            <ListRow
              left={<UserGear size={20} weight="duotone" color={colors.primary} />}
              title="Cuenta"
              showChevron
              onPress={() => router.push('/(app)/ajustes/cuenta' as never)}
            />
            <ListRow
              left={<ShieldCheck size={20} weight="duotone" color={colors.primary} />}
              title="Privacidad y datos"
              showChevron
              onPress={() => router.push('/(app)/ajustes/privacidad' as never)}
            />
          </Card>
        </View>

        <Button
          label={es.settings.security.signOutBtn}
          size="lg"
          variant="destructive"
          loading={signingOut}
          onPress={() => void handleSignOut(false)}
          icon={<SignOut size={18} color={colors.onPrimary} />}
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
            variant="destructive"
            loading={signingOut}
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
  sectionLabel: {
    paddingHorizontal: 4,
  },
});
