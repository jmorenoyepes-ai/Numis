import { router } from 'expo-router';
import {
  ArrowLeft,
  ArrowsClockwise,
  Bell,
  CaretRight,
  ChartPieSlice,
  LockKey,
  PiggyBank,
  Repeat,
  ShieldCheck,
  Star,
  Tag,
  Wallet,
} from 'phosphor-react-native';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSync } from '@/sync/useSync';
import { es } from '@/i18n/es';
import { useTheme, type ThemeMode } from '@/theme';
import { Card, Chip, TerracotaBackdrop, Text } from '@/ui';

export default function SettingsIndexScreen() {
  const { colors, mode, setMode, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const pending = useSync((s) => s.pending);

  const items = [
    {
      label: es.settings.pocketsItem,
      route: '/(app)/ajustes/bolsillos',
      Icon: Wallet,
      badge: null,
    },
    {
      label: es.settings.categoriesItem,
      route: '/(app)/ajustes/categorias',
      Icon: Tag,
      badge: null,
    },
    {
      label: 'Favoritos',
      route: '/(app)/ajustes/favoritos',
      Icon: Star,
      badge: null,
    },
    {
      label: 'Presupuestos',
      route: '/(app)/ajustes/presupuestos',
      Icon: ChartPieSlice,
      badge: null,
    },
    {
      label: 'Recurrentes',
      route: '/(app)/ajustes/recurrentes',
      Icon: Repeat,
      badge: null,
    },
    {
      label: 'Redondeo a la meta',
      route: '/(app)/ajustes/redondeo',
      Icon: PiggyBank,
      badge: null,
    },
    {
      label: 'Modo bolsillo',
      route: '/bolsillo/registro',
      Icon: LockKey,
      badge: null,
    },
    {
      label: es.settings.syncItem,
      route: '/(app)/ajustes/sincronizacion',
      Icon: ArrowsClockwise,
      badge: pending > 0 ? String(pending) : null,
    },
    {
      label: 'Notificaciones',
      route: '/(app)/ajustes/notificaciones',
      Icon: Bell,
      badge: null,
    },
    {
      label: es.settings.securityItem,
      route: '/(app)/ajustes/seguridad',
      Icon: ShieldCheck,
      badge: null,
    },
  ] as const;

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
          <Text variant="title">{es.settings.title}</Text>
        </Pressable>

        <Card style={{ gap: spacing.sm }}>
          <Text variant="label" color="inkMuted">
            {es.settings.themeSection}
          </Text>
          <View style={[styles.themeRow, { gap: spacing.xs }]}>
            {(
              [
                ['light', es.settings.themeLight],
                ['dark', es.settings.themeDark],
                ['system', es.settings.themeSystem],
              ] as const satisfies readonly (readonly [ThemeMode, string])[]
            ).map(([key, label]) => (
              <Chip
                key={key}
                label={label}
                selected={mode === key}
                onPress={() => setMode(key)}
              />
            ))}
          </View>
        </Card>

        <Card style={{ gap: spacing.xs }}>
          {items.map(({ label, route, Icon, badge }) => (
            <Pressable
              key={route}
              onPress={() => router.push(route as never)}
              style={styles.menuRow}
            >
              <View style={[styles.menuLeft, { gap: spacing.sm }]}>
                <Icon size={20} weight="duotone" color={colors.primary} />
                <Text variant="body">{label}</Text>
              </View>
              <View style={[styles.menuRight, { gap: spacing.xs }]}>
                {badge ? (
                  <View style={[styles.badge, { backgroundColor: colors.primarySoft }]}>
                    <Text variant="micro" color="primary">
                      {badge}
                    </Text>
                  </View>
                ) : null}
                <CaretRight size={16} color={colors.inkMuted} />
              </View>
            </Pressable>
          ))}
        </Card>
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
  themeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  menuLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  menuRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
});
