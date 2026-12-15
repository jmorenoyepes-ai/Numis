import React from 'react';
import { type StyleProp, type ViewProps, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme';
import { GlassSurface } from './GlassSurface';

export interface CardProps extends ViewProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function Card({ children, style, ...rest }: CardProps) {
  const { radii, spacing } = useTheme();

  return (
    <GlassSurface
      borderRadius={radii.card}
      style={[{ padding: spacing.lg }, style]}
      {...rest}
    >
      {children}
    </GlassSurface>
  );
}
