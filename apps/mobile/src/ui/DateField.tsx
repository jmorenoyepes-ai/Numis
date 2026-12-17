import { CalendarBlank, CaretLeft, CaretRight } from 'phosphor-react-native';
import React, { useMemo, useState } from 'react';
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

const WEEKDAYS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'] as const;

export function toIsoDate(d: Date): string {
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

function startOfWeekIso(ref: Date): string {
  const d = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate());
  const day = (d.getDay() + 6) % 7; // Monday = 0
  d.setDate(d.getDate() - day);
  return toIsoDate(d);
}

function startOfMonthIso(ref: Date): string {
  return toIsoDate(new Date(ref.getFullYear(), ref.getMonth(), 1));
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

function formatMonthTitle(year: number, month: number): string {
  const label = new Intl.DateTimeFormat('es-CO', {
    month: 'long',
    year: 'numeric',
  }).format(new Date(year, month, 1));
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export interface DatePickerSheetProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  value: string | null;
  onChange: (date: string | null) => void;
  allowClear?: boolean;
}

/**
 * Unified date selector sheet combining quick presets (Hoy, Ayer, Esta semana, Este mes)
 * and an interactive monthly mini calendar.
 */
export function DatePickerSheet({
  visible,
  onClose,
  title,
  value,
  onChange,
  allowClear = true,
}: DatePickerSheetProps) {
  const { colors, radii, spacing } = useTheme();
  const today = new Date();
  const todayIso = toIsoDate(today);
  const yesterdayIso = shiftDays(todayIso, -1);
  const weekStartIso = startOfWeekIso(today);
  const monthStartIso = startOfMonthIso(today);

  const initialDate = value ? new Date(`${value}T12:00:00`) : today;
  const [viewYear, setViewYear] = useState(
    Number.isNaN(initialDate.getTime()) ? today.getFullYear() : initialDate.getFullYear(),
  );
  const [viewMonth, setViewMonth] = useState(
    Number.isNaN(initialDate.getTime()) ? today.getMonth() : initialDate.getMonth(),
  );

  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const leadingEmpty = (firstDay.getDay() + 6) % 7; // Monday = 0
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: { iso: string | null; dayNum: number | null }[] = [];
    for (let i = 0; i < leadingEmpty; i++) {
      cells.push({ iso: null, dayNum: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({
        iso: toIsoDate(new Date(viewYear, viewMonth, d)),
        dayNum: d,
      });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const changeMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const selectDate = (iso: string) => {
    onChange(iso);
    const d = new Date(`${iso}T12:00:00`);
    if (!Number.isNaN(d.getTime())) {
      setViewYear(d.getFullYear());
      setViewMonth(d.getMonth());
    }
  };

  return (
    <Sheet visible={visible} onClose={onClose} title={title}>
      <View style={{ gap: spacing.md }}>
        {/* Quick presets */}
        <View style={[styles.presetsRow, { gap: spacing.xs }]}>
          <Chip label="Hoy" selected={value === todayIso} onPress={() => selectDate(todayIso)} />
          <Chip
            label="Ayer"
            selected={value === yesterdayIso}
            onPress={() => selectDate(yesterdayIso)}
          />
          <Chip
            label="Esta semana"
            selected={value === weekStartIso}
            onPress={() => selectDate(weekStartIso)}
          />
          <Chip
            label="Este mes"
            selected={value === monthStartIso}
            onPress={() => selectDate(monthStartIso)}
          />
        </View>

        {/* Mini interactive calendar */}
        <View
          style={[
            styles.calendarCard,
            {
              backgroundColor: colors.surface2,
              borderRadius: radii.card,
              padding: spacing.md,
              gap: spacing.sm,
            },
          ]}
        >
          <View style={styles.stepperRow}>
            <Pressable
              onPress={() => changeMonth(-1)}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Mes anterior"
              style={styles.stepBtn}
            >
              <CaretLeft size={18} color={colors.ink} />
            </Pressable>
            <Text variant="label" numberOfLines={1}>
              {formatMonthTitle(viewYear, viewMonth)}
            </Text>
            <Pressable
              onPress={() => changeMonth(1)}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Mes siguiente"
              style={styles.stepBtn}
            >
              <CaretRight size={18} color={colors.ink} />
            </Pressable>
          </View>

          <View style={styles.weekHeaderRow}>
            {WEEKDAYS.map((w, idx) => (
              <View key={idx} style={styles.dayCell}>
                <Text variant="micro" color="inkMuted">
                  {w}
                </Text>
              </View>
            ))}
          </View>

          <View style={styles.daysGrid}>
            {calendarCells.map((cell, idx) => {
              if (!cell.iso || cell.dayNum === null) {
                return <View key={`empty-${idx}`} style={styles.dayCell} />;
              }
              const isSelected = value === cell.iso;
              const isToday = todayIso === cell.iso;
              return (
                <Pressable
                  key={cell.iso}
                  onPress={() => selectDate(cell.iso!)}
                  accessibilityRole="button"
                  accessibilityLabel={formatReadable(cell.iso)}
                  style={[
                    styles.dayCell,
                    {
                      borderRadius: radii.chip,
                      backgroundColor: isSelected ? colors.primary : 'transparent',
                      borderWidth: isToday && !isSelected ? 1 : 0,
                      borderColor: colors.primary,
                    },
                  ]}
                >
                  <Text
                    variant="caption"
                    tabularNums
                    color={isSelected ? 'onPrimary' : isToday ? 'primary' : 'ink'}
                  >
                    {cell.dayNum}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {allowClear && value ? (
          <Button
            label="Quitar fecha"
            variant="ghost"
            size="sm"
            onPress={() => {
              onChange(null);
              onClose();
            }}
          />
        ) : null}

        <Button label="Listo" variant="primary" size="lg" onPress={onClose} />
      </View>
    </Sheet>
  );
}

/** Expo Go compatible date selector using unified presets + mini calendar Sheet. */
export function DateField({ label, value, onChange, allowClear = true }: DateFieldProps) {
  const { colors, radii, spacing } = useTheme();
  const [open, setOpen] = useState(false);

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
        <Text variant="body" color={value ? 'ink' : 'inkMuted'} numberOfLines={1}>
          {formatReadable(value)}
        </Text>
      </Pressable>

      <DatePickerSheet
        visible={open}
        onClose={() => setOpen(false)}
        title={label}
        value={value}
        onChange={onChange}
        allowClear={allowClear}
      />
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
  },
  stepBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  presetsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  calendarCard: {
    width: '100%',
  },
  weekHeaderRow: {
    flexDirection: 'row',
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.2857%',
    aspectRatio: 1,
    maxHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
