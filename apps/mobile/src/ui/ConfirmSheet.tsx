import React from 'react';
import { View } from 'react-native';

import { useTheme } from '@/theme';
import { Button } from './Button';
import { Sheet } from './Sheet';
import { Text } from './Text';

export interface ConfirmSheetProps {
  visible: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Standard confirmation bottom sheet (SKILL.md § 4). */
export function ConfirmSheet({
  visible,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Cancelar',
  destructive = false,
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmSheetProps) {
  const { spacing } = useTheme();

  return (
    <Sheet visible={visible} onClose={onCancel}>
      <View style={{ gap: spacing.md }}>
        <Text variant="heading">{title}</Text>
        <Text variant="body" color="inkMuted">
          {description}
        </Text>
        <Button
          label={confirmLabel}
          variant={destructive ? 'destructive' : 'primary'}
          size="lg"
          loading={loading}
          onPress={onConfirm}
        />
        <Button label={cancelLabel} variant="ghost" size="md" onPress={onCancel} />
      </View>
    </Sheet>
  );
}
