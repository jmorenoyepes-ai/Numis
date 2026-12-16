import { router } from 'expo-router';
import { ArrowLeft } from 'phosphor-react-native';
import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { es } from '@/i18n/es';
import { useTheme } from '@/theme';
import { TerracotaBackdrop, Text } from '@/ui';

export interface AuthShellProps {
  title?: string;
  subtitle?: string;
  showBack?: boolean;
  children: React.ReactNode;
}

export function AuthShell({ title, subtitle, showBack = true, children }: AuthShellProps) {
  const { colors, spacing } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      <TerracotaBackdrop />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            flexGrow: 1,
            paddingTop: insets.top + spacing.lg,
            paddingBottom: Math.max(insets.bottom, spacing.xl) + spacing.lg,
            paddingHorizontal: spacing.screen,
            gap: spacing.lg,
          }}
        >
          {showBack ? (
            <Pressable
              onPress={() => {
                if (router.canGoBack()) {
                  router.back();
                } else {
                  router.replace('/(auth)' as never);
                }
              }}
              accessibilityRole="button"
              accessibilityLabel={es.common.back}
              style={({ pressed }) => [
                styles.backBtn,
                {
                  backgroundColor: colors.glassSurface,
                  borderColor: colors.glassBorder,
                  opacity: pressed ? 0.75 : 1,
                },
              ]}
            >
              <ArrowLeft size={20} weight="regular" color={colors.ink} />
            </Pressable>
          ) : null}

          {title ? (
            <View style={{ gap: spacing.xs }}>
              <Text variant="title">{title}</Text>
              {subtitle ? (
                <Text variant="body" color="inkMuted">
                  {subtitle}
                </Text>
              ) : null}
            </View>
          ) : null}

          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
