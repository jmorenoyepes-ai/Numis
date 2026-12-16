import { WarningCircle } from 'phosphor-react-native';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';
import { Button } from './Button';
import { Card } from './Card';
import { Text } from './Text';

export interface ErrorStateProps {
  message: string;
  retryLabel?: string;
  onRetry?: () => void;
}

/** Standard error card explaining what happened and offering retry (SKILL.md § 4). */
export function ErrorState({
  message,
  retryLabel = 'Intentar de nuevo',
  onRetry,
}: ErrorStateProps) {
  const { colors, spacing } = useTheme();

  return (
    <Card style={[styles.card, { gap: spacing.sm, paddingVertical: spacing.lg }]}>
      <WarningCircle size={28} weight="duotone" color={colors.danger} />
      <Text variant="body" color="ink" style={styles.centered}>
        {message}
      </Text>
      {onRetry ? (
        <View style={styles.btnWrap}>
          <Button label={retryLabel} variant="secondary" size="sm" onPress={onRetry} />
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
  },
  centered: {
    textAlign: 'center',
  },
  btnWrap: {
    marginTop: 4,
  },
});
