import { CalendarBlank, CaretLeft, CaretRight } from 'phosphor-react-native';
import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';
import { Button } from './Button';
import { Chip } from './Chip';
import { Sheet } from './Sheet';
import { Text } from './Text';

export interface DateFieldProps {
  label: string;
  /** YYYY-MM-DD or null. */
  value: string | null;
  onChange: (date: string | null) => void;
  allowClear?: boolean;
}

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function shiftDays(iso: string | null, delta: number): string {
  const base = iso ? new Date(`${iso}T12:00:00`) : new Date();
  base.setDate(base.getDate() + delta);
  return toIsoDate(base);
}

function formatReadable(iso: string | null): string {
  if (!iso) return 'Sin fecha';
  const d = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('es-CO', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

/** Expo Go compatible date selector using Sheet (SKILL.md § 4). */
export function DateField({ label, value, onChange, allowClear = true }: DateFieldProps) {
  const { colors, radii, spacing } = useTheme();
  const [open, setOpen] = useState(false);

  const todayIso = toIsoDate(new Date());
  const currentIso = value ?? todayIso;

  return (
    <View style={{ gap: spacing.xs }}>
      <Text variant="label" color="inkMuted">
        {label}
      </Text>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={label}
        style={[
          styles.trigger,
          {
            backgroundColor: colors.surface2,
            borderColor: colors.border,
            borderRadius: radii.button,
            paddingHorizontal: spacing.lg,
          },
        ]}
      >
        <CalendarBlank size={18} color={colors.primary} />
        <Text variant="body" color={value ? 'ink' : 'inkMuted'}>
          {formatReadable(value)}
        </Text>
      </Pressable>

      <Sheet visible={open} onClose={() => setOpen(false)}>
        <View style={{ gap: spacing.md }}>
          <Text variant="heading">{label}</Text>

          <View style={styles.stepperRow}>
            <Pressable
              onPress={() => onChange(shiftDays(currentIso, -1))}
              hitSlop={8}
              style={styles.stepBtn}
            >
              <CaretLeft size={20} color={colors.ink} />
            </Pressable>
            <Text variant="heading" tabularNums>
              {formatReadable(currentIso)}
            </Text>
            <Pressable
              onPress={() => onChange(shiftDays(currentIso, 1))}
              hitSlop={8}
              style={styles.stepBtn}
            >
              <CaretRight size={20} color={colors.ink} />
            </Pressable>
          </View>

          <View style={[styles.presetsRow, { gap: spacing.xs }]}>
            <Chip
              label="Hoy"
              selected={value === todayIso}
              onPress={() => onChange(todayIso)}
            />
            <Chip
              label="+1 mes"
              selected={false}
              onPress={() => onChange(shiftDays(todayIso, 30))}
            />
            <Chip
              label="+3 meses"
              selected={false}
              onPress={() => onChange(shiftDays(todayIso, 90))}
            />
            <Chip
              label="+1 año"
              selected={false}
              onPress={() => onChange(shiftDays(todayIso, 365))}
            />
          </View>

          {allowClear && value ? (
            <Button
              label="Quitar fecha"
              variant="ghost"
              size="sm"
              onPress={() => {
                onChange(null);
                setOpen(false);
              }}
            />
          ) : null}

          <Button label="Listo" variant="primary" size="lg" onPress={() => setOpen(false)} />
        </View>
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  trigger: {
    minHeight: 48,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  stepBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  presetsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
});
