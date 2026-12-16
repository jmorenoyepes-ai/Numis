import { formatCOP } from '@numis/shared';
import * as Haptics from 'expo-haptics';
import { Backspace, CaretDown, Check, PencilSimple, Star, X } from 'phosphor-react-native';
import React, { useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

import { useFavorites } from '@/features/favorites/hooks';
import { useQuickAdd } from '@/features/transactions/hooks';
import { type MovementKind } from '@/features/transactions/service';
import { es } from '@/i18n/es';
import { useTheme } from '@/theme';
import { Button, CategoryIcon, Chip, Sheet, Text, resolveCategoryPair } from '@/ui';

export interface QuickAddSheetProps {
  visible: boolean;
  initialType?: MovementKind;
  onClose: () => void;
  onSaved: (id: string, message: string) => void;
}

const KEYPAD_ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['000', '0', 'BACK'],
] as const;

export function QuickAddSheet({
  visible,
  initialType = 'expense',
  onClose,
  onSaved,
}: QuickAddSheetProps) {
  const { colors, isDark, radii, spacing, typography } = useTheme();
  const [kind, setKind] = useState<MovementKind>(initialType);
  const { ready, pockets = [], categories = [], topCategories = [], last, save } = useQuickAdd(kind);
  const { favorites = [], register: registerFavorite } = useFavorites();

  const [digits, setDigits] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [selectedPocketId, setSelectedPocketId] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [showNoteInput, setShowNoteInput] = useState(false);
  const [showAllCategories, setShowAllCategories] = useState(false);
  const [showPockets, setShowPockets] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [dayOffset, setDayOffset] = useState<0 | 1 | 2>(0);
  const [error, setError] = useState<string | null>(null);

  const activeCategoryId = selectedCategoryId ?? last?.categoryId ?? categories[0]?.id ?? null;
  const activePocketId = selectedPocketId ?? last?.pocketId ?? pockets[0]?.id ?? null;

  const amount = Number(digits) || 0;
  const activePocket = pockets.find((p) => p.id === activePocketId) ?? pockets[0];
  const displayedCategories = showAllCategories
    ? categories
    : topCategories.length > 0
      ? topCategories
      : categories.slice(0, 6);

  const triggerSelectionHaptic = () => {
    if (Platform.OS !== 'web') {
      void Haptics.selectionAsync();
    }
  };

  const handleKeyPress = (key: string) => {
    triggerSelectionHaptic();
    setError(null);
    if (key === 'BACK') {
      setDigits((prev) => prev.slice(0, -1));
      return;
    }
    setDigits((prev) => {
      const next = (prev + key).replace(/^0+/, '');
      return next.length > 10 ? prev : next;
    });
  };

  const handleClearAll = () => {
    triggerSelectionHaptic();
    setDigits('');
  };

  const handleSave = () => {
    if (amount <= 0) return;
    if (!activeCategoryId || !activePocket) {
      setError(es.quickAdd.noPocket);
      return;
    }
    try {
      const occurred = new Date();
      if (dayOffset > 0) occurred.setDate(occurred.getDate() - dayOffset);
      const res = save({
        amount,
        categoryId: activeCategoryId,
        pocketId: activePocket.id,
        note: note.trim() || null,
        ...(dayOffset > 0 ? { occurredAt: occurred.toISOString() } : {}),
      });
      if (Platform.OS !== 'web') {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      onSaved(res.id, res.message);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo guardar');
    }
  };

  return (
    <Sheet visible={visible} onClose={onClose}>
      <View style={{ gap: spacing.md }}>
        {/* Header: close + [Gasto | Ingreso] */}
        <View style={styles.headerRow}>
          <Pressable
            onPress={onClose}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={es.common.close}
            style={styles.closeBtn}
          >
            <X size={20} weight="regular" color={colors.inkMuted} />
          </Pressable>

          <View
            style={[
              styles.segmented,
              {
                backgroundColor: colors.surface2,
                borderRadius: radii.chip,
              },
            ]}
          >
            {(['expense', 'income'] as const).map((item) => {
              const active = kind === item;
              return (
                <Pressable
                  key={item}
                  onPress={() => {
                    setKind(item);
                    setSelectedCategoryId(null);
                    setShowAllCategories(false);
                  }}
                  style={[
                    styles.segmentItem,
                    {
                      borderRadius: radii.chip,
                      backgroundColor: active ? colors.surface : 'transparent',
                    },
                  ]}
                >
                  <Text
                    variant="label"
                    color={active ? (item === 'income' ? 'income' : 'ink') : 'inkMuted'}
                  >
                    {item === 'expense' ? es.quickAdd.expense : es.quickAdd.income}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.closeBtn} />
        </View>

        {/* Big tabular amount + Pocket & Date */}
        <View style={styles.amountBlock}>
          <Text
            variant="amountXl"
            tabularNums
            color={amount === 0 ? 'inkMuted' : kind === 'income' ? 'income' : 'ink'}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {formatCOP(amount)}
          </Text>

          <View style={[styles.rowGap, { gap: spacing.xs }]}>
            <Pressable
              onPress={() => {
                setShowPockets((v) => !v);
                setShowDatePicker(false);
              }}
              style={[
                styles.pocketPill,
                {
                  backgroundColor: colors.surface2,
                  borderRadius: radii.chip,
                },
              ]}
            >
              <Text variant="caption" color="ink">
                {activePocket ? activePocket.name : es.quickAdd.pocketLabel}
              </Text>
              <CaretDown size={12} weight="bold" color={colors.inkMuted} />
            </Pressable>

            <Pressable
              onPress={() => {
                setShowDatePicker((v) => !v);
                setShowPockets(false);
              }}
              style={[
                styles.pocketPill,
                {
                  backgroundColor: colors.surface2,
                  borderRadius: radii.chip,
                },
              ]}
            >
              <Text variant="caption" color="inkMuted">
                {dayOffset === 0 ? es.quickAdd.dateToday : dayOffset === 1 ? 'Ayer' : 'Hace 2 días'}
              </Text>
              <CaretDown size={12} weight="bold" color={colors.inkMuted} />
            </Pressable>
          </View>
        </View>

        {showDatePicker ? (
          <View style={[styles.rowGap, { gap: spacing.xs, justifyContent: 'center' }]}>
            {(
              [
                [0, es.quickAdd.dateToday],
                [1, 'Ayer'],
                [2, 'Hace 2 días'],
              ] as const
            ).map(([offset, label]) => (
              <Chip
                key={offset}
                label={label}
                selected={dayOffset === offset}
                onPress={() => {
                  setDayOffset(offset);
                  setShowDatePicker(false);
                }}
              />
            ))}
          </View>
        ) : null}

        {showPockets && pockets.length > 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={[styles.rowGap, { gap: spacing.xs }]}>
              {pockets.map((p) => (
                <Chip
                  key={p.id}
                  label={p.name}
                  selected={p.id === activePocket?.id}
                  onPress={() => {
                    setSelectedPocketId(p.id);
                    setShowPockets(false);
                  }}
                />
              ))}
            </View>
          </ScrollView>
        ) : null}

        {/* Top 6 categories */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={[styles.rowGap, { gap: spacing.sm }]}>
            {displayedCategories.map((cat) => {
              const selected = cat.id === activeCategoryId;
              const pair = resolveCategoryPair(cat.color, isDark);
              return (
                <Chip
                  key={cat.id}
                  label={cat.name}
                  selected={selected}
                  onPress={() => setSelectedCategoryId(cat.id)}
                  icon={
                    <CategoryIcon
                      name={cat.icon}
                      size={16}
                      color={selected ? colors.primary : pair.fg}
                    />
                  }
                />
              );
            })}
            {categories.length > 6 && !showAllCategories ? (
              <Chip
                label="Más"
                selected={false}
                onPress={() => setShowAllCategories(true)}
              />
            ) : null}
          </View>
        </ScrollView>

        {/* Optional note */}
        {showNoteInput ? (
          <View
            style={[
              styles.noteBox,
              {
                backgroundColor: colors.surface2,
                borderRadius: radii.button,
                paddingHorizontal: spacing.md,
              },
            ]}
          >
            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder={es.quickAdd.notePlaceholder}
              placeholderTextColor={colors.inkMuted}
              style={[typography.body, { color: colors.ink, flex: 1, paddingVertical: 10 }]}
              maxLength={120}
              autoFocus
            />
            <Pressable onPress={() => setShowNoteInput(false)} hitSlop={8}>
              <Check size={18} color={colors.primary} />
            </Pressable>
          </View>
        ) : (
          <Pressable
            onPress={() => setShowNoteInput(true)}
            style={[styles.noteTrigger, { gap: spacing.xs }]}
          >
            <PencilSimple size={15} color={colors.inkMuted} />
            <Text variant="caption" color="inkMuted">
              {note.trim() ? note : es.quickAdd.notePlaceholder}
            </Text>
          </Pressable>
        )}

        {error ? (
          <Text variant="caption" color="danger" style={styles.centeredText}>
            {error}
          </Text>
        ) : null}

        {/* Favorites 1-tap row (Fase 4) */}
        {favorites.length > 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={[styles.rowGap, { gap: spacing.xs }]}>
              {favorites.slice(0, 6).map((fav) => (
                <Chip
                  key={fav.id}
                  label={`${fav.label} ${formatCOP(fav.amount)}`}
                  selected={false}
                  icon={<Star size={14} weight="duotone" color={colors.primary} />}
                  onPress={() => {
                    const res = registerFavorite(fav.id);
                    if (Platform.OS !== 'web') {
                      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                    }
                    onSaved(res.id, res.message);
                  }}
                />
              ))}
            </View>
          </ScrollView>
        ) : null}

        {/* Custom non-animated numeric keypad (CLAUDE.md & docs/10) */}
        <View style={{ gap: spacing.xs }}>
          {KEYPAD_ROWS.map((row, rIdx) => (
            <View key={rIdx} style={[styles.keypadRow, { gap: spacing.xs }]}>
              {row.map((key) => {
                const isBack = key === 'BACK';
                return (
                  <Pressable
                    key={key}
                    onPress={() => handleKeyPress(key)}
                    onLongPress={isBack ? handleClearAll : undefined}
                    accessibilityRole="button"
                    accessibilityLabel={isBack ? 'Borrar' : key}
                    style={({ pressed }) => [
                      styles.keyButton,
                      {
                        backgroundColor: pressed ? colors.surface2 : colors.surface,
                        borderColor: colors.border,
                        borderRadius: radii.button,
                      },
                    ]}
                  >
                    {isBack ? (
                      <Backspace size={22} weight="regular" color={colors.ink} />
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

        <Button
          label={kind === 'expense' ? es.quickAdd.saveExpense : es.quickAdd.saveIncome}
          variant="primary"
          disabled={!ready || amount <= 0}
          onPress={handleSave}
        />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  closeBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmented: {
    flexDirection: 'row',
    padding: 3,
  },
  segmentItem: {
    paddingHorizontal: 16,
    paddingVertical: 6,
  },
  amountBlock: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: 4,
  },
  pocketPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  rowGap: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  noteTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
  },
  noteBox: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  centeredText: {
    textAlign: 'center',
  },
  keypadRow: {
    flexDirection: 'row',
  },
  keyButton: {
    flex: 1,
    height: 54,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
