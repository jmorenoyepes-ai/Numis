import { formatCOP } from '@numis/shared';
import React from 'react';
import { View } from 'react-native';

import { useTheme } from '@/theme';
import { Text } from './Text';
import { TextField } from './TextField';

export interface AmountFieldProps {
  label: string;
  value: number;
  onChangeValue: (amount: number) => void;
  placeholder?: string;
  error?: string;
  maxDigits?: number;
}

/** Integer peso input formatted with formatCOP() (SKILL.md § 4). */
export function AmountField({
  label,
  value,
  onChangeValue,
  placeholder = '0',
  error,
  maxDigits = 12,
}: AmountFieldProps) {
  const { spacing } = useTheme();

  return (
    <View style={{ gap: spacing.xs }}>
      <Text variant="title" tabularNums color={value > 0 ? 'ink' : 'inkMuted'}>
        {formatCOP(value)}
      </Text>
      <TextField
        label={label}
        placeholder={placeholder}
        keyboardType="number-pad"
        value={value > 0 ? String(value) : ''}
        onChangeText={(text) => {
          const digits = text.replaceAll(/\D/g, '').slice(0, maxDigits);
          onChangeValue(Number(digits) || 0);
        }}
        error={error}
      />
    </View>
  );
}
