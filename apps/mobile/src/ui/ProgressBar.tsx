import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';

export interface ProgressBarProps {
  progress: number;
  color?: string;
  height?: number;
}

/** Linear progress bar for goals, budgets, and onboarding (SKILL.md § 4). */
export function ProgressBar({ progress, color, height = 8 }: ProgressBarProps) {
  const { colors } = useTheme();
  const clamped = Math.min(Math.max(progress, 0), 1);

  return (
    <View
      style={[
        styles.track,
        {
          height,
          backgroundColor: colors.surface2,
          borderRadius: height / 2,
        },
      ]}
    >
      <View
        style={[
          styles.fill,
          {
            width: `${Math.round(clamped * 100)}%`,
            backgroundColor: color ?? colors.primary,
            borderRadius: height / 2,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    width: '100%',
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
  },
});
