import { router } from 'expo-router';
import { Sparkle } from 'phosphor-react-native';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { AuthShell } from '@/features/auth/AuthShell';
import { es } from '@/i18n/es';
import { useTheme } from '@/theme';
import { Button, GlassSurface, NumisLogo, Text } from '@/ui';

const EDITORIAL_PILLARS = [
  {
    num: '01',
    title: 'Anota en 3 segundos',
    detail: 'Teclado propio y atajos para tu día a día.',
  },
  {
    num: '02',
    title: 'Tus bolsillos claros',
    detail: 'Efectivo, cuentas y metas sin enredos.',
  },
  {
    num: '03',
    title: 'Siempre contigo',
    detail: 'Funciona con o sin internet. Tu plata, tus reglas.',
  },
] as const;

export default function WelcomeScreen() {
  const { colors, spacing } = useTheme();

  return (
    <AuthShell showBack={false}>
      <View style={styles.content}>
        {/* Minimal editorial top bar */}
        <View style={styles.topBar}>
          <View style={[styles.brandRow, { gap: spacing.sm }]}>
            <NumisLogo size={42} />
            <Text variant="heading" color="ink">
              {es.auth.welcome.brand}
            </Text>
          </View>

          <View style={[styles.tagPill, { borderColor: colors.border }]}>
            <Text variant="micro" color="inkMuted">
              LIBRETA PERSONAL
            </Text>
          </View>
        </View>

        {/* Editorial Hero */}
        <View style={{ gap: spacing.md, marginTop: spacing.xl }}>
          <View>
            <Text style={styles.heroTitle} color="ink">
              Tu libreta diaria,
            </Text>
            <Text style={styles.heroTitle} color="primary">
              sin ruido bancario.
            </Text>
          </View>
          <Text variant="body" color="inkMuted" style={styles.heroSubtitle}>
            {es.auth.welcome.subtitle}
          </Text>
        </View>

        {/* Floating iOS Glass Widget Preview */}
        <GlassSurface borderRadius={22} style={styles.glassPreview}>
          <View style={styles.previewHeader}>
            <View style={styles.previewTag}>
              <Sparkle size={13} weight="fill" color={colors.primary} />
              <Text variant="micro" color="primary">
                DISPONIBLE HOY
              </Text>
            </View>
            <Text variant="micro" color="income">
              SIN INTERNET ✓
            </Text>
          </View>
          <View style={styles.previewMetrics}>
            <Text variant="title" tabularNums color="ink">
              $ 23.400
            </Text>
            <Text variant="caption" color="inkMuted" tabularNums>
              Saldo total $ 1.284.500
            </Text>
          </View>
        </GlassSurface>

        {/* Hairline editorial index (no boxy AI card) */}
        <View style={[styles.indexList, { borderTopColor: colors.border, marginTop: spacing.xl }]}>
          {EDITORIAL_PILLARS.map((item) => (
            <View
              key={item.num}
              style={[styles.indexRow, { borderBottomColor: colors.border, paddingVertical: 14 }]}
            >
              <Text variant="caption" color="primary" tabularNums style={styles.indexNum}>
                {item.num}
              </Text>
              <View style={styles.indexCopy}>
                <Text variant="subtitle" color="ink">
                  {item.title}
                </Text>
                <Text variant="caption" color="inkMuted">
                  {item.detail}
                </Text>
              </View>
            </View>
          ))}
        </View>

        {/* Clean action dock */}
        <View style={{ gap: spacing.xs, marginTop: spacing.xl }}>
          <Button
            label={es.auth.welcome.createAccount}
            variant="primary"
            onPress={() => router.push('/(auth)/registro' as never)}
          />
          <Button
            label={es.auth.welcome.haveAccount}
            variant="ghost"
            onPress={() => router.push('/(auth)/login' as never)}
          />
        </View>
      </View>
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    justifyContent: 'space-between',
    paddingTop: 6,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tagPill: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  heroTitle: {
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -1.0,
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
  heroSubtitle: {
    maxWidth: 320,
  },
  glassPreview: {
    padding: 16,
    gap: 8,
    marginTop: 16,
  },
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  previewTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  previewMetrics: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 8,
  },
  indexList: {
    borderTopWidth: 1,
  },
  indexRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderBottomWidth: 1,
    gap: 14,
  },
  indexNum: {
    marginTop: 3,
    width: 22,
  },
  indexCopy: {
    flex: 1,
    gap: 2,
  },
});
