import { router, useLocalSearchParams } from 'expo-router';
import { Trash } from 'phosphor-react-native';
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useQuickAddModal } from '@/features/transactions/QuickAddContext';
import {
  useCategories,
  useMovement,
  useMovementActions,
  usePockets,
} from '@/features/transactions/hooks';
import { es } from '@/i18n/es';
import { useTheme } from '@/theme';
import {
  AmountField,
  Button,
  Card,
  CategoryIcon,
  Chip,
  ConfirmSheet,
  DateField,
  EmptyState,
  ScreenHeader,
  Skeleton,
  TerracotaBackdrop,
  Text,
  TextField,
  friendlyErrorMessage,
  resolveCategoryPair,
} from '@/ui';

function isoToDateOnly(iso: string): string {
  return iso.slice(0, 10);
}

function mergeDateOnlyIntoIso(originalIso: string, dateOnly: string): string {
  const timePart = originalIso.includes('T') ? originalIso.slice(10) : 'T12:00:00.000Z';
  return `${dateOnly}${timePart}`;
}

export default function MovementDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors, isDark, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const tx = useMovement(id);
  const { update, remove } = useMovementActions();
  const { showUndoToast } = useQuickAddModal();
  const { pockets = [] } = usePockets();
  const kind = tx?.type === 'income' ? 'income' : 'expense';
  const { categories = [] } = useCategories(kind);

  const [amountDraft, setAmountDraft] = useState<number | null>(null);
  const [noteDraft, setNoteDraft] = useState<string | null>(null);
  const [categoryDraft, setCategoryDraft] = useState<string | null>(null);
  const [pocketDraft, setPocketDraft] = useState<string | null>(null);
  const [dateDraft, setDateDraft] = useState<string | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const amount = amountDraft ?? tx?.amount ?? 0;
  const note = noteDraft ?? (tx?.note ?? '');
  const categoryId = categoryDraft ?? tx?.category_id ?? null;
  const pocketId = pocketDraft ?? tx?.pocket_id ?? null;
  const dateValue = dateDraft ?? (tx ? isoToDateOnly(tx.occurred_at) : null);

  const handleSave = () => {
    if (!tx || amount <= 0) return;
    try {
      update(tx.id, {
        amount,
        note: note.trim() || null,
        ...(tx.type !== 'transfer' && categoryId ? { category_id: categoryId } : {}),
        ...(pocketId ? { pocket_id: pocketId } : {}),
        ...(dateValue ? { occurred_at: mergeDateOnlyIntoIso(tx.occurred_at, dateValue) } : {}),
      });
      router.back();
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'No se pudo actualizar el movimiento';
      setError(friendlyErrorMessage(msg) ?? msg);
    }
  };

  const handleDelete = () => {
    if (!tx) return;
    setConfirmDeleteOpen(false);
    const { undo } = remove(tx.id);
    showUndoToast(es.movements.deletedToast, undo);
    router.back();
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.bg }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <TerracotaBackdrop />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingTop: insets.top + spacing.lg,
          paddingBottom: insets.bottom + spacing.xxl,
          paddingHorizontal: spacing.screen,
          gap: spacing.lg,
        }}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          title={es.movementEdit.title}
          onBack={() => router.back()}
          action={
            tx ? (
              <Pressable
                onPress={() => setConfirmDeleteOpen(true)}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel={es.movementEdit.deleteBtn}
              >
                <Trash size={20} color={colors.danger} />
              </Pressable>
            ) : undefined
          }
        />

        {tx === undefined ? (
          <Card style={{ gap: spacing.md }}>
            <Skeleton height={48} />
            <Skeleton height={64} />
          </Card>
        ) : tx === null ? (
          <EmptyState
            title="Este movimiento ya no existe"
            description="Es posible que haya sido eliminado."
            actionLabel="Volver"
            onAction={() => router.back()}
          />
        ) : (
          <>
            <Card style={{ gap: spacing.md }}>
              <AmountField
                label={es.movementEdit.amountLabel}
                value={amount}
                onChangeValue={setAmountDraft}
              />
              <DateField
                label="Fecha"
                value={dateValue}
                onChange={(d) => setDateDraft(d)}
              />
              <TextField
                label={es.movementEdit.noteLabel}
                value={note}
                onChangeText={setNoteDraft}
                maxLength={120}
              />
            </Card>

            {tx.type !== 'transfer' ? (
              <Card style={{ gap: spacing.sm }}>
                <Text variant="label" color="inkMuted">
                  {es.movementEdit.categoryLabel}
                </Text>
                <View style={[styles.chipsWrap, { gap: spacing.xs }]}>
                  {categories.map((cat) => {
                    const selected = cat.id === categoryId;
                    const pair = resolveCategoryPair(cat.color, isDark);
                    return (
                      <Chip
                        key={cat.id}
                        label={cat.name}
                        selected={selected}
                        onPress={() => setCategoryDraft(cat.id)}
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
                </View>
              </Card>
            ) : null}

            <Card style={{ gap: spacing.sm }}>
              <Text variant="label" color="inkMuted">
                {es.movementEdit.pocketLabel}
              </Text>
              <View style={[styles.chipsWrap, { gap: spacing.xs }]}>
                {pockets.map((p) => (
                  <Chip
                    key={p.id}
                    label={p.name}
                    selected={p.id === pocketId}
                    onPress={() => setPocketDraft(p.id)}
                  />
                ))}
              </View>
            </Card>

            {error ? (
              <Text variant="label" color="danger">
                {error}
              </Text>
            ) : null}

            <Button
              label={es.movementEdit.saveBtn}
              size="lg"
              variant="primary"
              disabled={amount <= 0}
              onPress={handleSave}
            />
          </>
        )}
      </ScrollView>

      <ConfirmSheet
        visible={confirmDeleteOpen}
        title="¿Eliminar movimiento?"
        description="Podrás deshacer esta acción durante unos segundos desde la lista de movimientos."
        confirmLabel={es.movementEdit.deleteBtn}
        destructive
        onConfirm={handleDelete}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
});
