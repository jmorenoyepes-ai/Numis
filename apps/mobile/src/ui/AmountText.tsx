import React from 'react';
import { type StyleProp, type TextStyle } from 'react-native';

import { type TypographyVariant } from '@/theme';
import { Text } from './Text';

export type AmountType = 'expense' | 'income' | 'neutral';

export interface AmountTextProps {
  amount: number;
  type: AmountType;
  variant?: TypographyVariant;
  accessibilityLabel?: string;
  style?: StyleProp<TextStyle>;
}

// TODO(L1): Replace with formatCOP from @numis/shared once L1 is merged into main.
function formatCOPTemp(amount: number): string {
  const safeInt = Math.abs(Math.round(amount));
  const formatted = safeInt.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `$ ${formatted}`;
}

export function AmountText({
  amount,
  type,
  variant = 'body',
  accessibilityLabel,
  style,
}: AmountTextProps) {
  const prefix = type === 'expense' ? '−' : type === 'income' ? '+' : '';
  const color = type === 'income' ? 'income' : 'ink';
  const display = `${prefix}${formatCOPTemp(amount)}`;

  const spokenType = type === 'expense' ? 'Gasto' : type === 'income' ? 'Ingreso' : 'Saldo';

  return (
    <Text
      variant={variant}
      color={color}
      tabularNums
      accessibilityLabel={accessibilityLabel ?? `${spokenType} ${display}`}
      style={style}
    >
      {display}
    </Text>
  );
}
