import { formatCOP } from '@numis/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, Trash } from 'phosphor-react-native';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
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
  Button,
  Card,
  CategoryIcon,
  Chip,
  Skeleton,
  TerracotaBackdrop,
  Text,
  TextField,
  resolveCategoryPair,
} from '@/ui';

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

  const [amountDraft, setAmountDraft] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState<string | null>(null);
  const [categoryDraft, setCategoryDraft] = useState<string | null>(null);
  const [pocketDraft, setPocketDraft] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const amountStr = amountDraft ?? (tx ? String(tx.amount) : '');
  const note = noteDraft ?? (tx?.note ?? '');
  const categoryId = categoryDraft ?? tx?.category_id ?? null;
  const pocketId = pocketDraft ?? tx?.pocket_id ?? null;

  const parsedAmount = Number(amountStr.replaceAll(/\D/g, '')) || 0;

  const handleSave = () => {
    if (!tx || parsedAmount <= 0) return;
    try {
      update(tx.id, {
        amount: parsedAmount,
        note: note.trim() || null,
        ...(tx.type !== 'transfer' && categoryId ? { category_id: categoryId } : {}),
        ...(pocketId ? { pocket_id: pocketId } : {}),
      });
      router.back();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo actualizar');
    }
  };

  const handleDelete = () => {
    if (!tx) return;
    const { undo } = remove(tx.id);
    showUndoToast(es.movements.deletedToast, undo);
    router.back();
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      <TerracotaBackdrop />
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + spacing.lg,
          paddingBottom: insets.bottom + spacing.xxl,
          paddingHorizontal: spacing.screen,
          gap: spacing.lg,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerRow}>
          <Pressable
            onPress={() => router.back()}
            hitSlop={10}
            style={[styles.backBtn, { gap: spacing.xs }]}
          >
            <ArrowLeft size={20} color={colors.ink} />
            <Text variant="heading">{es.movementEdit.title}</Text>
          </Pressable>

          {tx ? (
            <Pressable onPress={handleDelete} hitSlop={10}>
              <Trash size={20} color={colors.danger} />
            </Pressable>
          ) : null}
        </View>

        {tx === undefined ? (
          <Card style={{ gap: spacing.md }}>
            <Skeleton height={48} />
            <Skeleton height={64} />
          </Card>
        ) : tx === null ? (
          <Card>
            <Text variant="body" color="inkMuted">
              Este movimiento ya no existe.
            </Text>
          </Card>
        ) : (
          <>
            <Card style={{ gap: spacing.md }}>
              <Text variant="amountXl" tabularNums>
                {formatCOP(parsedAmount)}
              </Text>
              <TextField
                label={es.movementEdit.amountLabel}
                keyboardType="number-pad"
                value={amountStr}
                onChangeText={(text) => setAmountDraft(text.replaceAll(/\D/g, '').slice(0, 12))}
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
              variant="primary"
              disabled={parsedAmount <= 0}
              onPress={handleSave}
            />
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
});
