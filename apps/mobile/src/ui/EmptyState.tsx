import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';
import { Button } from './Button';
import { Card } from './Card';
import { Text } from './Text';

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

/** Standard empty state with icon, title, text, and optional CTA (SKILL.md § 4). */
export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  const { spacing } = useTheme();

  return (
    <Card style={[styles.card, { gap: spacing.sm, paddingVertical: spacing.xl }]}>
      {icon ? <View>{icon}</View> : null}
      <Text variant="subtitle" style={styles.centered}>
        {title}
      </Text>
      <Text variant="body" color="inkMuted" style={styles.centered}>
        {description}
      </Text>
      {actionLabel && onAction ? (
        <View style={styles.btnWrap}>
          <Button label={actionLabel} variant="secondary" size="md" onPress={onAction} />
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
