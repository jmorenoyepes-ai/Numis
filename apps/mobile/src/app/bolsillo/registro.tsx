import { formatCOP } from '@numis/shared';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { Backspace, CheckCircle, LockKeyOpen } from 'phosphor-react-native';
import React, { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { usePocketMode } from '@/features/pocketMode/hooks';
import { type MovementKind } from '@/features/transactions/service';
import { useTheme } from '@/theme';
import { Button, Card, Chip, TerracotaBackdrop, Text } from '@/ui';

const KEYPAD_ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['000', '0', 'BACK'],
] as const;

export default function PocketModeRegisterScreen() {
  const { type: rawType } = useLocalSearchParams<{ type?: string }>();
  const initialKind: MovementKind = rawType === 'income' ? 'income' : 'expense';
  const { colors, radii, spacing } = useTheme();
  const insets = useSafeAreaInsets();

  const [kind, setKind] = useState<MovementKind>(initialKind);
  const { options, save, registerFavorite } = usePocketMode(kind);
  const [digits, setDigits] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [selectedPocketId, setSelectedPocketId] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  const categories = options?.categories ?? [];
  const pockets = options?.pockets ?? [];
  const favorites = options?.favorites ?? [];
  const activeCategoryId = selectedCategoryId ?? categories[0]?.id ?? null;
  const activePocketId = selectedPocketId ?? pockets[0]?.id ?? null;
  const amount = Number(digits) || 0;

  const hapticTap = () => {
    if (Platform.OS !== 'web') void Haptics.selectionAsync();
  };

  const handleKey = (key: string) => {
    hapticTap();
    setSavedMessage(null);
    if (key === 'BACK') {
      setDigits((prev) => prev.slice(0, -1));
      return;
    }
    setDigits((prev) => {
      const next = (prev + key).replace(/^0+/, '');
      return next.length > 10 ? prev : next;
    });
  };

  const handleSave = () => {
    if (amount <= 0 || !activeCategoryId || !activePocketId) return;
    const res = save({
      amount,
      categoryId: activeCategoryId,
      pocketId: activePocketId,
    });
    if (Platform.OS !== 'web') {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    setDigits('');
    setSavedMessage(res.message);
  };

  const handleFavorite = (id: string) => {
    const res = registerFavorite(id);
    if (Platform.OS !== 'web') {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    setSavedMessage(res.message);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      <TerracotaBackdrop />
      <View
        style={[
          styles.content,
          {
            paddingTop: insets.top + spacing.md,
            paddingBottom: insets.bottom + spacing.lg,
            paddingHorizontal: spacing.screen,
            gap: spacing.md,
          },
        ]}
      >
        <Card style={{ paddingVertical: spacing.sm, paddingHorizontal: spacing.md }}>
          <Text variant="caption" color="inkMuted" style={styles.centered}>
            Modo bolsillo · no se muestran tus saldos
          </Text>
        </Card>

        <View style={styles.typeRow}>
          <Chip
            label="Gasto"
            selected={kind === 'expense'}
            onPress={() => {
              setKind('expense');
              setSelectedCategoryId(null);
            }}
          />
          <Chip
            label="Ingreso"
            selected={kind === 'income'}
            onPress={() => {
              setKind('income');
              setSelectedCategoryId(null);
            }}
          />
        </View>

        <View style={styles.amountWrap}>
          <Text variant="amountXl" tabularNums color={amount === 0 ? 'inkMuted' : 'ink'}>
            {formatCOP(amount)}
          </Text>
        </View>

        {savedMessage ? (
          <Card style={{ gap: spacing.xs, backgroundColor: colors.incomeSoft }}>
            <View style={[styles.row, { gap: spacing.xs }]}>
              <CheckCircle size={18} weight="duotone" color={colors.income} />
              <Text variant="label" color="income">
                Listo ✓ · {savedMessage}
              </Text>
            </View>
            <Pressable onPress={() => router.replace('/bloqueo' as never)}>
              <View style={[styles.row, { gap: 6 }]}>
                <LockKeyOpen size={14} color={colors.primary} />
                <Text variant="caption" color="primary">
                  Desbloquear para ver más
                </Text>
              </View>
            </Pressable>
          </Card>
        ) : null}

        {favorites.length > 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.noGrow}>
            <View style={[styles.row, { gap: spacing.xs }]}>
              {favorites.map((fav) => (
                <Chip
                  key={fav.id}
                  label={`★ ${fav.label}`}
                  selected={false}
                  onPress={() => handleFavorite(fav.id)}
                />
              ))}
            </View>
          </ScrollView>
        ) : null}

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.noGrow}>
          <View style={[styles.row, { gap: spacing.xs }]}>
            {categories.map((cat) => (
              <Chip
                key={cat.id}
                label={cat.name}
                selected={cat.id === activeCategoryId}
                onPress={() => setSelectedCategoryId(cat.id)}
              />
            ))}
          </View>
        </ScrollView>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.noGrow}>
          <View style={[styles.row, { gap: spacing.xs }]}>
            {pockets.map((p) => (
              <Chip
                key={p.id}
                label={p.name}
                selected={p.id === activePocketId}
                onPress={() => setSelectedPocketId(p.id)}
              />
            ))}
          </View>
        </ScrollView>

        <View style={{ gap: spacing.xs }}>
          {KEYPAD_ROWS.map((row, rIdx) => (
            <View key={rIdx} style={[styles.keypadRow, { gap: spacing.xs }]}>
              {row.map((key) => {
                const isBack = key === 'BACK';
                return (
                  <Pressable
                    key={key}
                    onPress={() => handleKey(key)}
                    onLongPress={isBack ? () => setDigits('') : undefined}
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

        <Button
          label={kind === 'expense' ? 'Guardar gasto' : 'Guardar ingreso'}
          variant="primary"
          disabled={amount <= 0 || !activeCategoryId || !activePocketId}
          onPress={handleSave}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    justifyContent: 'space-between',
  },
  centered: {
    textAlign: 'center',
  },
  typeRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  amountWrap: {
    alignItems: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  noGrow: {
    flexGrow: 0,
  },
  keypadRow: {
    flexDirection: 'row',
  },
  keyButton: {
    flex: 1,
    height: 52,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
