import * as Haptics from 'expo-haptics';
import { Backspace } from 'phosphor-react-native';
import React from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';
import { Text } from './Text';

const KEYPAD_ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['000', '0', 'BACK'],
] as const;

export interface NumericKeypadProps {
  onKey: (key: string) => void;
  onClear?: () => void;
  keyHeight?: number;
}

/**
 * In-app non-animated numeric keypad for COP integer amounts (CLAUDE.md § Interfaz y diseño).
 */
export function NumericKeypad({ onKey, onClear, keyHeight = 60 }: NumericKeypadProps) {
  const { colors, radii } = useTheme();

  const triggerHaptic = () => {
    if (Platform.OS !== 'web') {
      void Haptics.selectionAsync();
    }
  };

  return (
    <View style={styles.container}>
      {KEYPAD_ROWS.map((row, rowIndex) => (
        <View key={rowIndex} style={styles.row}>
          {row.map((key) => {
            const isBack = key === 'BACK';
            return (
              <Pressable
                key={key}
                onPress={() => {
                  triggerHaptic();
                  onKey(key);
                }}
                onLongPress={
                  isBack && onClear
                    ? () => {
                        triggerHaptic();
                        onClear();
                      }
                    : undefined
                }
                accessibilityRole="button"
                accessibilityLabel={isBack ? 'Borrar dígito' : `Número ${key}`}
                style={({ pressed }) => [
                  styles.keyButton,
                  {
                    height: keyHeight,
                    backgroundColor: pressed ? colors.surface2 : 'transparent',
                    borderRadius: radii.button,
                  },
                ]}
              >
                {isBack ? (
                  <Backspace size={22} color={colors.ink} />
                ) : (
                  <Text variant="heading" tabularNums>
                    {key}
                  </Text>
                )}
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 4,
  },
  row: {
    flexDirection: 'row',
    gap: 4,
  },
  keyButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
