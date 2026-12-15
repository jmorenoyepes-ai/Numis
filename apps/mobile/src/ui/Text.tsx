import React from 'react';
import { Text as RNText, type StyleProp, type TextProps as RNTextProps, type TextStyle } from 'react-native';

import { useTheme, type ThemeColors, type TypographyVariant } from '@/theme';

export type TextColorToken = Extract<
  keyof ThemeColors,
  'ink' | 'inkMuted' | 'primary' | 'onPrimary' | 'income' | 'warning' | 'danger'
>;

export interface TextProps extends RNTextProps {
  variant?: TypographyVariant;
  color?: TextColorToken;
  tabularNums?: boolean;
  style?: StyleProp<TextStyle>;
}

export function Text({
  variant = 'body',
  color = 'ink',
  tabularNums = false,
  maxFontSizeMultiplier = 1.3,
  style,
  ...rest
}: TextProps) {
  const { colors, typography } = useTheme();

  return (
    <RNText
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      style={[
        typography[variant],
        { color: colors[color] },
        tabularNums ? { fontVariant: ['tabular-nums'] } : undefined,
        style,
      ]}
      {...rest}
    />
  );
}
