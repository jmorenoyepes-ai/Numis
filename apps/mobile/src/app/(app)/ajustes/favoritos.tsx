import { formatCOP } from '@numis/shared';
import { router } from 'expo-router';
import { ArrowLeft, Plus, Star, Trash } from 'phosphor-react-native';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useFavorites } from '@/features/favorites/hooks';
import { useCategories, usePockets } from '@/features/transactions/hooks';
import { useTheme } from '@/theme';
import { Button, Card, Chip, Sheet, Skeleton, TerracotaBackdrop, Text, TextField } from '@/ui';

export default function FavoritesSettingsScreen() {
  const { colors, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const { favorites, create, remove } = useFavorites();
  const { categories = [] } = useCategories('expense');
  const { pockets = [] } = usePockets();

  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [amountStr, setAmountStr] = useState('');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [pocketId, setPocketId] = useState<string | null>(null);

  const activeCategoryId = categoryId ?? categories[0]?.id ?? null;
  const activePocketId = pocketId ?? pockets[0]?.id ?? null;

  const handleCreate = () => {
    const amount = Number(amountStr.replaceAll(/\D/g, '')) || 0;
    if (!name.trim() || amount <= 0 || !activeCategoryId || !activePocketId) return;
    create({
      label: name.trim(),
      type: 'expense',
      amount,
      category_id: activeCategoryId,
      pocket_id: activePocketId,
    });
    setName('');
    setAmountStr('');
    setOpen(false);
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
        <Pressable
          onPress={() => router.back()}
          hitSlop={10}
          style={[styles.backBtn, { gap: spacing.xs }]}
        >
          <ArrowLeft size={20} color={colors.ink} />
          <Text variant="title">Favoritos</Text>
        </Pressable>

        <Button
          label="Nuevo favorito"
          variant="primary"
          onPress={() => setOpen(true)}
          icon={<Plus size={18} color={colors.onPrimary} />}
        />

        {favorites === undefined ? (
          <Card style={{ gap: spacing.sm }}>
            <Skeleton height={44} />
            <Skeleton height={44} />
          </Card>
        ) : favorites.length === 0 ? (
          <Card style={{ gap: spacing.xs }}>
            <Text variant="body" color="inkMuted">
              Guarda tus gastos repetidos (como el pasaje o el tinto) para anotarlos en un toque.
            </Text>
          </Card>
        ) : (
          <Card style={{ gap: spacing.sm }}>
            {favorites.map((fav) => (
              <View key={fav.id} style={styles.row}>
                <View style={[styles.rowLeft, { gap: spacing.sm }]}>
                  <Star size={18} weight="duotone" color={colors.primary} />
                  <View>
                    <Text variant="label">{fav.label}</Text>
                    <Text variant="caption" color="inkMuted" tabularNums>
                      {formatCOP(fav.amount)}
                    </Text>
                  </View>
                </View>

                <Pressable onPress={() => remove(fav.id)} hitSlop={8}>
                  <Trash size={16} color={colors.inkMuted} />
                </Pressable>
              </View>
            ))}
          </Card>
        )}
      </ScrollView>

      <Sheet visible={open} onClose={() => setOpen(false)}>
        <View style={{ gap: spacing.md }}>
          <Text variant="heading">Nuevo favorito</Text>
          <TextField
            label="Nombre"
            placeholder="Ej: Pasaje, Tinto"
            value={name}
            onChangeText={setName}
          />
          <TextField
            label="Monto"
            placeholder="3200"
            keyboardType="number-pad"
            value={amountStr}
            onChangeText={(t) => setAmountStr(t.replaceAll(/\D/g, '').slice(0, 12))}
          />

          <Text variant="label" color="inkMuted">
            Categoría
          </Text>
          <View style={[styles.chipsWrap, { gap: spacing.xs }]}>
            {categories.slice(0, 8).map((c) => (
              <Chip
                key={c.id}
                label={c.name}
                selected={c.id === activeCategoryId}
                onPress={() => setCategoryId(c.id)}
              />
            ))}
          </View>

          <Text variant="label" color="inkMuted">
            Bolsillo
          </Text>
          <View style={[styles.chipsWrap, { gap: spacing.xs }]}>
            {pockets.map((p) => (
              <Chip
                key={p.id}
                label={p.name}
                selected={p.id === activePocketId}
                onPress={() => setPocketId(p.id)}
              />
            ))}
          </View>

          <Button
            label="Guardar favorito"
            variant="primary"
            disabled={!name.trim() || (Number(amountStr) || 0) <= 0}
            onPress={handleCreate}
          />
        </View>
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
});
