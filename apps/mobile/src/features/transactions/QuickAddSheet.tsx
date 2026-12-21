import { formatCOP } from '@numis/shared';
import * as Haptics from 'expo-haptics';
import {
  Backspace,
  CaretDown,
  Check,
  Microphone,
  PencilSimple,
  Star,
  X,
} from 'phosphor-react-native';
import React, { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { useFavorites } from '@/features/favorites/hooks';
import { useQuickAdd, useVoiceDraft } from '@/features/transactions/hooks';
import { type MovementKind, type VoiceDraft } from '@/features/transactions/service';
import { type RoundupProposal } from '@/features/smart/service';
import { es } from '@/i18n/es';
import { useTheme } from '@/theme';
import {
  Button,
  CategoryIcon,
  Chip,
  DatePickerSheet,
  SegmentedControl,
  Sheet,
  Text,
  friendlyErrorMessage,
  resolveCategoryPair,
  toIsoDate,
} from '@/ui';

export interface QuickAddSheetProps {
  visible: boolean;
  initialType?: MovementKind;
  onClose: () => void;
  onSaved: (id: string, message: string, roundup: RoundupProposal | null) => void;
}

const KEYPAD_ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['000', '0', 'BACK'],
] as const;

const TYPE_OPTIONS = [
  { value: 'expense' as const, label: es.quickAdd.expense },
  { value: 'income' as const, label: es.quickAdd.income },
];

export function QuickAddSheet({
  visible,
  initialType = 'expense',
  onClose,
  onSaved,
}: QuickAddSheetProps) {
  const { colors, isDark, radii, spacing, typography } = useTheme();
  const [kind, setKind] = useState<MovementKind>(initialType);
  const {
    ready,
    pockets = [],
    categories = [],
    topCategories = [],
    last,
    save,
  } = useQuickAdd(kind);
  const parseVoiceDraft = useVoiceDraft();
  const { favorites = [], register: registerFavorite } = useFavorites(kind);

  const [digits, setDigits] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [selectedPocketId, setSelectedPocketId] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [showNoteInput, setShowNoteInput] = useState(false);
  const [showVoiceInput, setShowVoiceInput] = useState(false);
  const [voiceText, setVoiceText] = useState('');
  const [voicePreview, setVoicePreview] = useState<VoiceDraft | null>(null);
  const [showAllCategories, setShowAllCategories] = useState(false);
  const [showPockets, setShowPockets] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [dayOffset, setDayOffset] = useState<0 | 1 | 2>(0);
  const [customDateIso, setCustomDateIso] = useState<string | null>(null);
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
    if (Platform.OS !== 'web') void Haptics.selectionAsync();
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
      let occurredAtIso: string | undefined;
      if (customDateIso) {
        occurredAtIso = new Date(`${customDateIso}T12:00:00`).toISOString();
      } else if (dayOffset > 0) {
        const occurred = new Date();
        occurred.setDate(occurred.getDate() - dayOffset);
        occurredAtIso = occurred.toISOString();
      }
      const res = save({
        amount,
        categoryId: activeCategoryId,
        pocketId: activePocket.id,
        note: note.trim() || null,
        ...(occurredAtIso ? { occurredAt: occurredAtIso } : {}),
      });
      if (Platform.OS !== 'web') {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      onSaved(res.id, res.message, 'roundup' in res ? res.roundup : null);
    } catch (e) {
      setError(
        friendlyErrorMessage(e instanceof Error ? e.message : undefined) ?? 'No se pudo guardar',
      );
    }
  };

  return (
    <Sheet visible={visible} onClose={onClose}>
      <View style={{ gap: spacing.sm }}>
        {/* Header: close + SegmentedControl */}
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

          <View style={styles.segmentWrap}>
            <SegmentedControl
              options={TYPE_OPTIONS}
              value={kind}
              onChange={(next) => {
                setKind(next);
                setSelectedCategoryId(null);
                setShowAllCategories(false);
              }}
            />
          </View>

          <Pressable
            onPress={() => {
              triggerSelectionHaptic();
              setShowVoiceInput((v) => !v);
              setVoicePreview(null);
            }}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Dictar movimiento por voz"
            style={styles.closeBtn}
          >
            <Microphone
              size={20}
              weight={showVoiceInput ? 'fill' : 'regular'}
              color={showVoiceInput ? colors.primary : colors.inkMuted}
            />
          </Pressable>
        </View>

        {showVoiceInput ? (
          <View
            style={{
              backgroundColor: colors.surface2,
              borderRadius: radii.card,
              padding: spacing.sm,
              gap: spacing.xs,
            }}
          >
            <Text variant="caption" color="inkMuted">
              Toca el micrófono de tu teclado o escribe lo que gastaste o recibiste:
            </Text>
            <View style={{ flexDirection: 'row', gap: spacing.xs, alignItems: 'center' }}>
              <TextInput
                value={voiceText}
                onChangeText={(t) => {
                  setVoiceText(t);
                  setVoicePreview(null);
                }}
                placeholder='Ej: "Gasté 20 mil en almuerzo"'
                placeholderTextColor={colors.inkMuted}
                returnKeyType="done"
                onSubmitEditing={() => setVoicePreview(parseVoiceDraft(voiceText))}
                style={{
                  flex: 1,
                  color: colors.ink,
                  backgroundColor: colors.surface,
                  borderRadius: radii.button,
                  borderWidth: 1,
                  borderColor: colors.border,
                  paddingHorizontal: spacing.sm,
                  paddingVertical: spacing.xs,
                  fontSize: 14,
                }}
              />
              <Button
                label="Entender"
                size="sm"
                variant="secondary"
                disabled={!voiceText.trim()}
                onPress={() => setVoicePreview(parseVoiceDraft(voiceText))}
              />
            </View>
            {voicePreview ? (
              <View
                style={{
                  backgroundColor: colors.surface,
                  borderRadius: radii.button,
                  padding: spacing.sm,
                  gap: spacing.xs,
                  borderWidth: 1,
                  borderColor: colors.primary,
                }}
              >
                <Text variant="label" color="primary">
                  Entendí: &ldquo;{voicePreview.heard}&rdquo;
                </Text>
                <Text variant="caption" color="ink">
                  {voicePreview.type === 'income' ? 'Ingreso' : 'Gasto'}
                  {voicePreview.amount
                    ? ` · ${formatCOP(voicePreview.amount)}`
                    : ' · Falta el monto'}
                  {voicePreview.note ? ` · ${voicePreview.note}` : ''}
                </Text>
                <View style={{ flexDirection: 'row', gap: spacing.xs }}>
                  <Button
                    label="Aplicar"
                    size="sm"
                    variant="primary"
                    onPress={() => {
                      setKind(voicePreview.type);
                      if (voicePreview.amount) setDigits(String(voicePreview.amount));
                      if (voicePreview.categoryId) setSelectedCategoryId(voicePreview.categoryId);
                      if (voicePreview.pocketId) setSelectedPocketId(voicePreview.pocketId);
                      if (voicePreview.note) {
                        setNote(voicePreview.note);
                        setShowNoteInput(true);
                      }
                      setShowVoiceInput(false);
                      setVoicePreview(null);
                      setVoiceText('');
                    }}
                  />
                  <Button
                    label="Limpiar"
                    size="sm"
                    variant="ghost"
                    onPress={() => {
                      setVoiceText('');
                      setVoicePreview(null);
                    }}
                  />
                </View>
              </View>
            ) : null}
          </View>
        ) : null}

        {/* Big tabular amount + separate Pocket & Date chips */}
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
                styles.selectorPill,
                { backgroundColor: colors.surface2, borderRadius: radii.chip },
              ]}
            >
              <Text variant="caption" color="ink" numberOfLines={1} style={{ maxWidth: 140 }}>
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
                styles.selectorPill,
                { backgroundColor: colors.surface2, borderRadius: radii.chip },
              ]}
            >
              <Text variant="caption" color="inkMuted">
                {customDateIso
                  ? customDateIso
                  : dayOffset === 0
                    ? es.quickAdd.dateToday
                    : dayOffset === 1
                      ? 'Ayer'
                      : 'Hace 2 días'}
              </Text>
              <CaretDown size={12} weight="bold" color={colors.inkMuted} />
            </Pressable>
          </View>
        </View>

        {showPockets && pockets.length > 0 ? (
          <View style={[styles.gridWrap, { gap: spacing.xs }]}>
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
        ) : null}

        {showDatePicker ? (
          <View style={[styles.gridWrap, { gap: spacing.xs }]}>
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
                selected={!customDateIso && dayOffset === offset}
                onPress={() => {
                  setCustomDateIso(null);
                  setDayOffset(offset);
                  setShowDatePicker(false);
                }}
              />
            ))}
            <Chip
              label="Elegir fecha"
              selected={customDateIso !== null}
              onPress={() => {
                setShowDatePicker(false);
                setCalendarOpen(true);
              }}
            />
          </View>
        ) : null}

        <DatePickerSheet
          visible={calendarOpen}
          onClose={() => setCalendarOpen(false)}
          title="Fecha del movimiento"
          value={customDateIso ?? toIsoDate(new Date())}
          allowClear={false}
          onChange={(iso) => {
            if (iso) setCustomDateIso(iso);
          }}
        />

        {/* Categories in grid */}
        <View style={[styles.gridWrap, { gap: spacing.xs }]}>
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
                    size={15}
                    color={selected ? colors.primary : pair.fg}
                  />
                }
              />
            );
          })}
          {categories.length > 6 && !showAllCategories ? (
            <Chip label="Más" selected={false} onPress={() => setShowAllCategories(true)} />
          ) : null}
        </View>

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
              style={[typography.body, { color: colors.ink, flex: 1, paddingVertical: 8 }]}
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
            <PencilSimple size={14} color={colors.inkMuted} />
            <Text variant="caption" color="inkMuted" numberOfLines={1} style={{ flexShrink: 1 }}>
              {note.trim() ? note : es.quickAdd.notePlaceholder}
            </Text>
          </Pressable>
        )}

        {kind === 'expense' && favorites.length > 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={[styles.rowGap, { gap: spacing.xs }]}>
              {favorites.slice(0, 6).map((fav) => (
                <Chip
                  key={fav.id}
                  label={`${fav.label} ${formatCOP(fav.amount)}`}
                  selected={false}
                  icon={<Star size={13} weight="duotone" color={colors.primary} />}
                  onPress={() => {
                    const res = registerFavorite(fav.id);
                    if (Platform.OS !== 'web') {
                      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                    }
                    onSaved(res.id, res.message, res.roundup);
                  }}
                />
              ))}
            </View>
          </ScrollView>
        ) : null}

        {error ? (
          <Text variant="caption" color="danger" style={styles.centeredText}>
            {error}
          </Text>
        ) : null}

        {/* Borderless 64px non-animated numeric keypad (SKILL.md § 5) */}
        <View style={{ gap: 4 }}>
          {KEYPAD_ROWS.map((row, rIdx) => (
            <View key={rIdx} style={[styles.keypadRow, { gap: 4 }]}>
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
                        backgroundColor: pressed ? colors.surface2 : 'transparent',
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
          size="lg"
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
    gap: 8,
  },
  closeBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentWrap: {
    flex: 1,
    maxWidth: 220,
  },
  amountBlock: {
    alignItems: 'center',
    gap: 6,
  },
  selectorPill: {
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
  gridWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  noteTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 2,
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
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
