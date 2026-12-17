import { router } from 'expo-router';
import { ArrowLeft } from 'phosphor-react-native';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { es } from '@/i18n/es';
import { useTheme } from '@/theme';
import { GlassSurface } from './GlassSurface';
import { Text } from './Text';

export interface ScreenHeaderProps {
  title: string;
  onBack?: () => void;
  action?: React.ReactNode;
}

/** Standard header with 44x44 glass back button, title, and optional right action (SKILL.md § 4). */
export function ScreenHeader({ title, onBack, action }: ScreenHeaderProps) {
  const { colors, spacing } = useTheme();

  const handleBack = () => {
    if (onBack) {
      onBack();
      return;
    }
    if (router.canGoBack()) {
      router.back();
    }
  };

  return (
    <View style={[styles.row, { gap: spacing.md }]}>
      <Pressable
        onPress={handleBack}
        accessibilityRole="button"
        accessibilityLabel={es.common.back}
        style={styles.backWrap}
      >
        <GlassSurface borderRadius={22} interactive style={styles.backBtn}>
          <ArrowLeft size={20} weight="regular" color={colors.ink} />
        </GlassSurface>
      </Pressable>

      <Text variant="title" numberOfLines={2} style={styles.title}>
        {title}
      </Text>

      {action ? <View>{action}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backWrap: {
    width: 44,
    height: 44,
  },
  backBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    flex: 1,
  },
});
