import { formatCOP } from '@numis/shared';
import { router } from 'expo-router';
import { ArrowDown, ArrowUp, Plus, Star, Trash } from 'phosphor-react-native';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useFavorites } from '@/features/favorites/hooks';
import type { FavoriteView } from '@/features/favorites/service';
import { useCategories, usePockets } from '@/features/transactions/hooks';
import { useTheme } from '@/theme';
import {
  AmountField,
  Button,
  Card,
  Chip,
  ConfirmSheet,
  EmptyState,
  ListRow,
  ScreenHeader,
  Sheet,
  Skeleton,
  TerracotaBackdrop,
  Text,
  TextField,
  usePrivacy,
} from '@/ui';

export default function FavoritesSettingsScreen() {
  const { colors, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const { favorites, create, update, reorder, remove } = useFavorites();
  const { categories = [] } = useCategories('expense');
  const hidden = usePrivacy((s) => s.hidden);
  const { pockets = [] } = usePockets();

  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [amount, setAmount] = useState(0);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [pocketId, setPocketId] = useState<string | null>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  // The favorite being edited (tap on its row); null while creating a new one.
  const [editing, setEditing] = useState<FavoriteView | null>(null);

  const activeCategoryId = categoryId ?? categories[0]?.id ?? null;
  const activePocketId = pocketId ?? pockets[0]?.id ?? null;
  // Income favorites keep their category: this screen only lists expense categories.
  const showCategories = !editing || editing.type === 'expense';

  const openNew = () => {
    setEditing(null);
    setName('');
    setAmount(0);
    setCategoryId(null);
    setPocketId(null);
    setOpen(true);
  };

  const openEdit = (fav: FavoriteView) => {
    setEditing(fav);
    setName(fav.label);
    setAmount(fav.amount);
    setCategoryId(fav.category_id);
    setPocketId(fav.pocket_id);
    setOpen(true);
  };

  const handleSave = () => {
    if (!name.trim() || amount <= 0 || !activeCategoryId || !activePocketId) return;
    const values = {
      label: name.trim(),
      amount,
      category_id: activeCategoryId,
      pocket_id: activePocketId,
    };
    if (editing) update(editing.id, values);
    else create({ ...values, type: 'expense' });
    setEditing(null);
    setName('');
    setAmount(0);
    setOpen(false);
  };

  const moveFavorite = (index: number, delta: -1 | 1) => {
    if (!favorites) return;
    const target = index + delta;
    if (target < 0 || target >= favorites.length) return;
    const next = [...favorites];
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    reorder(next.map((f) => f.id));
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
        <ScreenHeader
          title="Favoritos"
          onBack={() => router.back()}
          action={
            <Button
              label="Nuevo"
              size="sm"
              variant="primary"
              onPress={openNew}
              icon={<Plus size={16} color={colors.onPrimary} />}
            />
          }
        />

        {favorites === undefined ? (
          <Card style={{ gap: spacing.sm }}>
            <Skeleton height={44} />
            <Skeleton height={44} />
          </Card>
        ) : favorites.length === 0 ? (
          <EmptyState
            icon={<Star size={28} weight="duotone" color={colors.primary} />}
            title="Sin favoritos guardados"
            description="Guarda tus gastos repetidos (como el pasaje o el tinto) para anotarlos en un toque."
            actionLabel="Crear favorito"
            onAction={openNew}
          />
        ) : (
          <Card style={{ gap: spacing.xs, paddingVertical: spacing.xs }}>
            <Text variant="caption" color="inkMuted" style={{ paddingHorizontal: spacing.xs }}>
              Los 2 primeros aparecen en las acciones rápidas del ícono de la app.
            </Text>
            {favorites.map((fav, idx) => (
              <ListRow
                key={fav.id}
                left={<Star size={18} weight="duotone" color={colors.primary} />}
                title={fav.label}
                onPress={() => openEdit(fav)}
                subtitle={hidden ? '••••' : formatCOP(fav.amount)}
                right={
                  <View style={[styles.rowLeft, { gap: spacing.sm }]}>
                    <Pressable
                      onPress={() => moveFavorite(idx, -1)}
                      disabled={idx === 0}
                      hitSlop={8}
                      accessibilityRole="button"
                      accessibilityLabel={`Subir ${fav.label}`}
                      style={{ opacity: idx === 0 ? 0.3 : 1 }}
                    >
                      <ArrowUp size={16} color={colors.inkMuted} />
                    </Pressable>
                    <Pressable
                      onPress={() => moveFavorite(idx, 1)}
                      disabled={idx === favorites.length - 1}
                      hitSlop={8}
                      accessibilityRole="button"
                      accessibilityLabel={`Bajar ${fav.label}`}
                      style={{ opacity: idx === favorites.length - 1 ? 0.3 : 1 }}
                    >
                      <ArrowDown size={16} color={colors.inkMuted} />
                    </Pressable>
                    <Pressable
                      onPress={() => setDeleteTargetId(fav.id)}
                      hitSlop={8}
                      accessibilityRole="button"
                      accessibilityLabel={`Eliminar ${fav.label}`}
                    >
                      <Trash size={16} color={colors.danger} />
                    </Pressable>
                  </View>
                }
              />
            ))}
          </Card>
        )}
      </ScrollView>

      <Sheet visible={open} onClose={() => setOpen(false)}>
        <ScrollView showsVerticalScrollIndicator={false}>
          <View style={{ gap: spacing.md }}>
            <Text variant="heading">{editing ? 'Editar favorito' : 'Nuevo favorito'}</Text>
            <TextField
              label="Nombre"
              placeholder="Ej: Pasaje bus, Tinto"
              value={name}
              onChangeText={setName}
            />
            <AmountField label="Monto" value={amount} onChangeValue={setAmount} />
            {showCategories ? (
              <>
                <Text variant="label" color="inkMuted">
                  Categoría
                </Text>
                <View style={[styles.chipsWrap, { gap: spacing.xs }]}>
                  {categories.map((c) => (
                    <Chip
                      key={c.id}
                      label={c.name}
                      selected={c.id === activeCategoryId}
                      onPress={() => setCategoryId(c.id)}
                    />
                  ))}
                </View>
              </>
            ) : null}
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
              label={editing ? 'Guardar cambios' : 'Guardar favorito'}
              size="lg"
              variant="primary"
              disabled={!name.trim() || amount <= 0}
              onPress={handleSave}
            />
          </View>
        </ScrollView>
      </Sheet>

      <ConfirmSheet
        visible={deleteTargetId !== null}
        title="¿Eliminar favorito?"
        description="Dejará de aparecer en tus accesos rápidos, pero tus movimientos ya anotados no cambian."
        confirmLabel="Eliminar"
        destructive
        onConfirm={() => {
          if (deleteTargetId) remove(deleteTargetId);
          setDeleteTargetId(null);
        }}
        onCancel={() => setDeleteTargetId(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
