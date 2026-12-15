import { router } from 'expo-router';
import { Briefcase, Bus, Coffee, WifiSlash } from 'phosphor-react-native';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { AuthShell } from '@/features/auth/AuthShell';
import { es } from '@/i18n/es';
import { getCategoryColor, useTheme } from '@/theme';
import { AmountText, Button, Card, NumisLogo, Text } from '@/ui';

const PREVIEW_ROWS = [
  { id: 'coffee', label: 'Tinto', time: '8:15 a. m.', amount: 2000, type: 'expense' as const, colorId: 'cobre', Icon: Coffee },
  { id: 'bus', label: 'Pasaje', time: '12:30 p. m.', amount: 3200, type: 'expense' as const, colorId: 'petroleo', Icon: Bus },
  { id: 'extra', label: 'Trabajo extra', time: 'ayer', amount: 50000, type: 'income' as const, colorId: 'oliva', Icon: Briefcase },
] as const;

export default function WelcomeScreen() {
  const { colors, isDark, spacing } = useTheme();

  return (
    <AuthShell showBack={false}>
      <View style={styles.content}>
        <View style={{ gap: spacing.lg }}>
          <View style={styles.brandHeader}>
            <NumisLogo size={60} />
            <View style={styles.brandMeta}>
              <Text variant="title" color="primary">
                {es.auth.welcome.brand}
              </Text>
              <View
                style={[
                  styles.offlinePill,
                  {
                    backgroundColor: colors.glassSurface,
                    borderColor: colors.glassBorder,
                  },
                ]}
              >
                <WifiSlash size={13} weight="bold" color={colors.income} />
                <Text variant="caption" color="income">
                  {es.auth.welcome.demoPill}
                </Text>
              </View>
            </View>
          </View>

          <View style={{ gap: spacing.xs }}>
            <Text variant="title">{es.auth.welcome.tagline}</Text>
            <Text variant="body" color="inkMuted">
              {es.auth.welcome.subtitle}
            </Text>
          </View>

          <Card style={{ gap: spacing.sm }}>
            {PREVIEW_ROWS.map(({ id, label, time, amount, type, colorId, Icon }) => {
              const cat = getCategoryColor(colorId, isDark);
              return (
                <View
                  key={id}
                  style={[
                    styles.ledgerRow,
                    {
                      paddingHorizontal: spacing.sm,
                      paddingVertical: spacing.xs,
                    },
                  ]}
                >
                  <View style={styles.rowLeft}>
                    <View style={[styles.iconBadge, { backgroundColor: cat.soft }]}>
                      <Icon size={18} weight="duotone" color={cat.fg} />
                    </View>
                    <View>
                      <Text variant="label">{label}</Text>
                      <Text variant="caption" color="inkMuted">
                        {time}
                      </Text>
                    </View>
                  </View>
                  <AmountText amount={amount} type={type} variant="label" />
                </View>
              );
            })}
          </Card>
        </View>

        <View style={{ gap: spacing.sm, marginTop: spacing.lg }}>
          <Button
            label={es.auth.welcome.createAccount}
            variant="primary"
            onPress={() => router.push('/(auth)/registro' as never)}
          />
          <Button
            label={es.auth.welcome.haveAccount}
            variant="secondary"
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
    paddingTop: 8,
  },
  brandHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  brandMeta: {
    gap: 4,
    alignItems: 'flex-start',
  },
  offlinePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  ledgerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconBadge: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
