import { formatCOP, type Sign } from '@numis/shared';
import React from 'react';
import { type StyleProp, type TextStyle } from 'react-native';

import { type TypographyVariant } from '@/theme';
import { Text } from './Text';
import { usePrivacy } from './usePrivacy';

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
  const hidden = usePrivacy((s) => s.hidden);
  const color = type === 'income' ? 'income' : 'ink';
  const display = hidden ? '••••••' : formatCOP(amount, SIGN_BY_TYPE[type]);
  const spokenType = type === 'expense' ? 'Gasto' : type === 'income' ? 'Ingreso' : 'Saldo';

  return (
    <Text
      variant={variant}
      color={color}
      tabularNums
      // break-ui: "−$ 999.999.999.999" en una línea, encogiéndose antes que partirse o salirse.
      numberOfLines={1}
      adjustsFontSizeToFit
      minimumFontScale={0.5}
      accessibilityLabel={
        accessibilityLabel ?? (hidden ? `${spokenType} oculto` : `${spokenType} ${display}`)
      }
      style={style}
    >
      {display}
    </Text>
  );
}
