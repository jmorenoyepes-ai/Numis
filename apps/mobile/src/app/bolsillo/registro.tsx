import { formatCOP } from '@numis/shared';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { CheckCircle, LockKeyOpen, ShieldCheck } from 'phosphor-react-native';
import React, { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { usePocketMode } from '@/features/pocketMode/hooks';
import { parsePrefill } from '@/features/pocketMode/service';
import { type MovementKind } from '@/features/transactions/service';
import { useTheme } from '@/theme';
import {
  Button,
  Card,
  CategoryIcon,
  Chip,
  NumericKeypad,
  SegmentedControl,
  TerracotaBackdrop,
  Text,
  resolveCategoryPair,
} from '@/ui';

const TYPE_OPTIONS = [
  { value: 'expense' as const, label: 'Gasto' },
  { value: 'income' as const, label: 'Ingreso' },
];

interface SessionEntry {
  id: string;
  kind: MovementKind;
  amount?: number;
  label: string;
}

/**
 * Isolated pocket mode registration: NEVER shows account or pocket balances,
 * while clearly displaying the amounts registered during the current session.
 */
export default function PocketModeRegisterScreen() {
  const { type: rawType, ...params } = useLocalSearchParams<{ type?: string; monto?: string; categoria?: string; nota?: string }>();
  // From "Completar a mano" in the voice screen: start with what was already heard (HU-80).
  const [prefill] = useState(() => parsePrefill(params));
  const initialKind: MovementKind = rawType === 'income' ? 'income' : 'expense';
  const { colors, isDark, radii, spacing } = useTheme();
  const insets = useSafeAreaInsets();

  const [kind, setKind] = useState<MovementKind>(initialKind);
  const { options, save, registerFavorite } = usePocketMode(kind);
  const [digits, setDigits] = useState(prefill.amount ? String(prefill.amount) : '');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(prefill.categoryId);
  const [pendingNote, setPendingNote] = useState(prefill.note);
  const [selectedPocketId, setSelectedPocketId] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const [sessionEntries, setSessionEntries] = useState<SessionEntry[]>([]);

  const categories = options?.categories ?? [];
  const pockets = options?.pockets ?? [];
  const favorites = options?.favorites ?? [];
  const activeCategoryId = categories.some((c) => c.id === selectedCategoryId)
    ? selectedCategoryId
    : (categories[0]?.id ?? null);
  const activePocketId = selectedPocketId ?? pockets[0]?.id ?? null;
  const amount = Number(digits) || 0;

  const handleKey = (key: string) => {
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
    const cat = categories.find((c) => c.id === activeCategoryId);
    const pocket = pockets.find((p) => p.id === activePocketId);
    const res = save({
      amount,
      categoryId: activeCategoryId,
      pocketId: activePocketId,
      note: pendingNote,
    });
    setPendingNote(null);
    if (Platform.OS !== 'web') {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    setSessionEntries((prev) => [
      {
        id: res.id,
        kind,
        amount,
        label: `${cat?.name ?? 'Movimiento'} · ${pocket?.name ?? ''}`.trim(),
      },
      ...prev.slice(0, 4),
    ]);
    setDigits('');
    setSavedMessage(res.message);
  };

  const handleFavorite = (id: string) => {
    const fav = favorites.find((f) => f.id === id);
    const res = registerFavorite(id);
    if (Platform.OS !== 'web') {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    if (fav) {
      setSessionEntries((prev) => [
        { id: res.id, kind: 'expense', amount: fav.amount, label: fav.label },
        ...prev.slice(0, 4),
      ]);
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
            paddingTop: insets.top + spacing.sm,
            paddingBottom: Math.max(insets.bottom, spacing.md),
            paddingHorizontal: spacing.screen,
          },
        ]}
      >
        {/* Top bar */}
        <View style={[styles.topBar, { gap: spacing.sm }]}>
          <View
            style={[
              styles.privacyPill,
              {
                backgroundColor: colors.surface2,
                borderRadius: radii.chip,
                paddingHorizontal: spacing.sm,
                paddingVertical: 5,
              },
            ]}
          >
            <ShieldCheck size={14} weight="duotone" color={colors.primary} />
            <Text variant="micro" color="inkMuted" numberOfLines={1}>
              Modo bolsillo · saldos ocultos
            </Text>
          </View>

          <Pressable
            onPress={() => router.replace('/bloqueo' as never)}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Desbloquear"
            style={[styles.unlockBtn, { gap: 4 }]}
          >
            <LockKeyOpen size={14} color={colors.primary} />
            <Text variant="micro" color="primary">
              Salir
            </Text>
          </Pressable>
        </View>

        <ScrollView
          style={styles.scrollArea}
          contentContainerStyle={{ gap: spacing.sm, paddingVertical: spacing.xs }}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.segmentWrap}>
            <SegmentedControl
              options={TYPE_OPTIONS}
              value={kind}
              onChange={(next) => {
                setKind(next);
                setSelectedCategoryId(null);
              }}
            />
          </View>

          <Card style={[styles.amountCard, { paddingVertical: spacing.md }]}>
            <Text variant="micro" color="inkMuted">
              {kind === 'expense' ? 'Monto del gasto' : 'Monto del ingreso'}
            </Text>
            <Text
              variant="amountXl"
              tabularNums
              color={amount === 0 ? 'inkMuted' : kind === 'income' ? 'income' : 'ink'}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {formatCOP(amount)}
            </Text>
          </Card>

          {savedMessage ? (
            <Card style={{ gap: spacing.xs, backgroundColor: colors.incomeSoft }}>
              <View style={[styles.row, { gap: spacing.xs }]}>
                <CheckCircle size={18} weight="duotone" color={colors.income} />
                <Text variant="label" color="income" style={styles.flexOne}>
                  {savedMessage}
                </Text>
              </View>
            </Card>
          ) : null}

          {sessionEntries.length > 0 ? (
            <Card style={{ gap: spacing.xs }}>
              <Text variant="micro" color="inkMuted">
                Registrados en esta sesión
              </Text>
              {sessionEntries.map((entry) => (
                <View key={entry.id} style={styles.sessionRow}>
                  <Text variant="caption" color="ink" numberOfLines={1} style={styles.flexOne}>
                    {entry.label}
                  </Text>
                  <Text
                    variant="label"
                    tabularNums
                    color={entry.kind === 'income' ? 'income' : 'ink'}
                  >
                    {entry.amount !== undefined
                      ? formatCOP(entry.amount, entry.kind === 'income' ? 'plus' : 'minus')
                      : 'Registrado'}
                  </Text>
                </View>
              ))}
            </Card>
          ) : null}

          {kind === 'expense' && favorites.length > 0 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.noGrow}>
              <View style={[styles.row, { gap: spacing.xs }]}>
                {favorites.map((fav) => (
                  <Chip
                    key={fav.id}
                    label={`★ ${fav.label} ${formatCOP(fav.amount)}`}
                    selected={false}
                    onPress={() => handleFavorite(fav.id)}
                  />
                ))}
              </View>
            </ScrollView>
          ) : null}

          <View style={[styles.gridWrap, { gap: spacing.xs }]}>
            {categories.slice(0, 6).map((cat) => {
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
                      size={14}
                      color={selected ? colors.primary : pair.fg}
                    />
                  }
                />
              );
            })}
          </View>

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
        </ScrollView>

        <View style={{ gap: spacing.xs }}>
          <NumericKeypad
            keyHeight={56}
            onKey={handleKey}
            onClear={() => setDigits('')}
          />

          <Button
            label={kind === 'expense' ? 'Guardar gasto' : 'Guardar ingreso'}
            variant="primary"
            size="lg"
            disabled={amount <= 0 || !activeCategoryId || !activePocketId}
            onPress={handleSave}
          />
        </View>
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
    gap: 8,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  privacyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
  unlockBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  scrollArea: {
    flex: 1,
  },
  segmentWrap: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 240,
  },
  amountCard: {
    alignItems: 'center',
    gap: 2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  flexOne: {
    flex: 1,
  },
  sessionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  noGrow: {
    flexGrow: 0,
  },
  gridWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
});
