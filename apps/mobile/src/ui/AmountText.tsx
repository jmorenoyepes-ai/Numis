import { formatCOP, type Sign } from '@numis/shared';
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

const SIGN_BY_TYPE: Record<AmountType, Sign> = {
  expense: 'minus',
  income: 'plus',
  neutral: 'none',
};

export function AmountText({
  amount,
  type,
  variant = 'body',
  accessibilityLabel,
  style,
}: AmountTextProps) {
  const color = type === 'income' ? 'income' : 'ink';
  const display = formatCOP(amount, SIGN_BY_TYPE[type]);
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
