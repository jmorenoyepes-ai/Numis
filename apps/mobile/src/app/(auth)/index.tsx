import { router } from 'expo-router';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { es } from '@/i18n/es';
import { useTheme } from '@/theme';
import { Button, NumisLogo, TerracotaBackdrop, Text } from '@/ui';

function EditorialIllustration() {
  const { colors } = useTheme();
  return (
    <Svg width={210} height={140} viewBox="0 0 210 140" accessibilityLabel="Libreta Numis">
      {/* Warm paper card */}
      <Rect
        x="24"
        y="16"
        width="162"
        height="108"
        rx="20"
        fill={colors.surface}
        stroke={colors.border}
        strokeWidth="1.5"
      />
      {/* Ledger lines */}
      <Path
        d="M 46 46 H 134 M 46 68 H 116 M 46 90 H 146"
        stroke={colors.border}
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      {/* Terracotta coin accent */}
      <Circle cx="156" cy="56" r="18" fill={colors.primarySoft} />
      <Circle cx="156" cy="56" r="11" fill={colors.primary} />
      {/* Olive positive dot */}
      <Circle cx="156" cy="90" r="6" fill={colors.income} />
    </Svg>
  );
}

/**
 * Welcome screen: logo, one phrase, illustration, "Crear cuenta" (lg) and "Ya tengo cuenta" (ghost).
 * No scroll, no decorative numbering, no uppercase badges (SKILL.md § 5).
 */
export default function WelcomeScreen() {
  const { colors, spacing } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      <TerracotaBackdrop />
      <View
        style={[
          styles.content,
          {
            paddingTop: insets.top + spacing.xl,
            paddingBottom: Math.max(insets.bottom, spacing.xl),
            paddingHorizontal: spacing.screen,
          },
        ]}
      >
        <View style={[styles.brandRow, { gap: spacing.sm }]}>
          <NumisLogo size={44} />
          <Text variant="heading" color="ink">
            {es.auth.welcome.brand}
          </Text>
        </View>

        <View style={styles.heroCenter}>
          <EditorialIllustration />
          <View style={{ gap: spacing.xs, alignItems: 'center' }}>
            <Text variant="title" style={styles.centered}>
              {es.auth.welcome.tagline}
            </Text>
            <Text variant="body" color="inkMuted" style={[styles.centered, styles.subtitle]}>
              {es.auth.welcome.subtitle}
            </Text>
          </View>
        </View>

        <View style={{ gap: spacing.xs }}>
          <Button
            label="Crear cuenta"
            variant="primary"
            size="lg"
            onPress={() => router.push('/(auth)/registro' as never)}
          />
          <Button
            label={es.auth.welcome.haveAccount}
            variant="ghost"
            size="md"
            onPress={() => router.push('/(auth)/login' as never)}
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
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
    justifyContent: 'space-between',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  heroCenter: {
    alignItems: 'center',
    gap: 20,
  },
  centered: {
    textAlign: 'center',
  },
  subtitle: {
    maxWidth: 300,
  },
});
