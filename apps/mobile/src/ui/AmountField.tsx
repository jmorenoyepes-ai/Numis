import { formatCOP } from '@numis/shared';
import React, { useState } from 'react';
import { Keyboard, Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';
import { Button } from './Button';
import { NumericKeypad } from './NumericKeypad';
import { Sheet } from './Sheet';
import { Text } from './Text';

export interface AmountFieldProps {
  label: string;
  value: number;
  onChangeValue: (amount: number) => void;
  placeholder?: string;
  error?: string;
  maxDigits?: number;
}

/**
 * Integer peso input with custom in-app numeric keypad so the native keyboard
 * never covers form fields or action buttons.
 */
export function AmountField({
  label,
  value,
  onChangeValue,
  placeholder = '$ 0',
  error,
  maxDigits = 12,
}: AmountFieldProps) {
  const { colors, radii, spacing } = useTheme();
  const [open, setOpen] = useState(false);
  const [draftDigits, setDraftDigits] = useState('');

  const openKeypad = () => {
    Keyboard.dismiss();
    setDraftDigits(value > 0 ? String(value) : '');
    setOpen(true);
  };

  const draftAmount = Number(draftDigits) || 0;

  const handleKey = (key: string) => {
    if (key === 'BACK') {
      setDraftDigits((prev) => prev.slice(0, -1));
      return;
    }
    setDraftDigits((prev) => {
      const next = (prev + key).replace(/^0+/, '');
      return next.length > maxDigits ? prev : next;
    });
  };

  const handleConfirm = () => {
    onChangeValue(draftAmount);
    setOpen(false);
  };

  return (
    <View style={{ gap: spacing.xs }}>
      <Text variant="label" color="inkMuted">
        {label}
      </Text>

      <Pressable
        onPress={openKeypad}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value > 0 ? formatCOP(value) : placeholder}`}
        style={({ pressed }) => [
          styles.trigger,
          {
            backgroundColor: pressed ? colors.surface : colors.surface2,
            borderColor: error ? colors.danger : colors.border,
            borderRadius: radii.button,
            paddingHorizontal: spacing.lg,
          },
        ]}
      >
        <Text
          variant="heading"
          tabularNums
          color={value > 0 ? 'ink' : 'inkMuted'}
          numberOfLines={1}
        >
          {value > 0 ? formatCOP(value) : placeholder}
        </Text>
        <Text variant="micro" color="primary">
          Editar
        </Text>
      </Pressable>

      {error ? (
        <Text variant="caption" color="danger">
          {error}
        </Text>
      ) : null}

      <Sheet visible={open} onClose={() => setOpen(false)} title={label}>
        <View style={{ gap: spacing.md }}>
          <View
            style={[
              styles.displayBox,
              {
                backgroundColor: colors.surface2,
                borderRadius: radii.card,
                padding: spacing.lg,
              },
            ]}
          >
            <Text
              variant="amountXl"
              tabularNums
              color={draftAmount > 0 ? 'ink' : 'inkMuted'}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {formatCOP(draftAmount)}
            </Text>
          </View>

          <NumericKeypad
            onKey={handleKey}
            onClear={() => setDraftDigits('')}
          />

          <View style={[styles.actionsRow, { gap: spacing.sm }]}>
            <Button
              label="Limpiar"
              variant="ghost"
              size="md"
              style={styles.actionBtn}
              onPress={() => setDraftDigits('')}
            />
            <Button
              label="Listo"
              variant="primary"
              size="md"
              style={styles.actionBtn}
              onPress={handleConfirm}
            />
          </View>
        </View>
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  trigger: {
    minHeight: 52,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  displayBox: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionsRow: {
    flexDirection: 'row',
  },
  actionBtn: {
    flex: 1,
  },
});
