import { router } from 'expo-router';
import { Archive, PencilSimple, Plus, Tag } from 'phosphor-react-native';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useCategories } from '@/features/transactions/hooks';
import { es } from '@/i18n/es';
import { categoryColors, useTheme } from '@/theme';
import {
  AVAILABLE_CATEGORY_ICONS,
  Button,
  Card,
  CategoryIcon,
  ConfirmSheet,
  EmptyState,
  ListRow,
  ScreenHeader,
  SegmentedControl,
  Sheet,
  Skeleton,
  TerracotaBackdrop,
  Text,
  TextField,
  friendlyErrorMessage,
  resolveCategoryPair,
} from '@/ui';

export default function CategoriesScreen() {
  const { colors, isDark, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const [kind, setKind] = useState<'expense' | 'income'>('expense');
  const { categories, create, update, archive } = useCategories(kind, {
    includeArchived: true,
  });

  const [createOpen, setCreateOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [selectedIcon, setSelectedIcon] = useState<string>('Tag');
  const [selectedColor, setSelectedColor] = useState<string>(categoryColors[0].light.fg);
  const [error, setError] = useState<string | null>(null);
  const [archiveTargetId, setArchiveTargetId] = useState<string | null>(null);

  const handleSave = () => {
    if (!name.trim()) return;
    try {
      if (editingId) {
        update(editingId, { name: name.trim(), icon: selectedIcon, color: selectedColor });
      } else {
        create({
          name: name.trim(),
          icon: selectedIcon,
          color: selectedColor,
        });
      }
      setName('');
      setEditingId(null);
      setError(null);
      setCreateOpen(false);
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'No se pudo guardar';
      setError(friendlyErrorMessage(msg) ?? msg);
    }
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
          title={es.settings.categories.title}
          onBack={() => router.back()}
          action={
            <Button
              label={es.settings.categories.newBtn}
              size="sm"
              variant="primary"
              onPress={() => {
                setEditingId(null);
                setName('');
                setSelectedIcon(kind === 'income' ? 'Briefcase' : 'ShoppingCart');
                setSelectedColor(categoryColors[0].light.fg);
                setError(null);
                setCreateOpen(true);
              }}
              icon={<Plus size={16} color={colors.onPrimary} />}
            />
          }
        />

        <SegmentedControl<'expense' | 'income'>
          options={[
            { value: 'expense', label: es.movements.filterExpense },
            { value: 'income', label: es.movements.filterIncome },
          ]}
          value={kind}
          onChange={setKind}
        />

        {categories === undefined ? (
          <Card style={{ gap: spacing.sm }}>
            <Skeleton height={44} />
            <Skeleton height={44} />
          </Card>
        ) : categories.length === 0 ? (
          <EmptyState
            icon={<Tag size={28} color={colors.primary} />}
            title="Sin categorías"
            description="Crea categorías para organizar tus gastos o ingresos."
            actionLabel={es.settings.categories.newBtn}
            onAction={() => setCreateOpen(true)}
          />
        ) : (
          <Card style={{ gap: spacing.xs, paddingVertical: spacing.xs }}>
            {categories.map((cat) => {
              const pair = resolveCategoryPair(cat.color, isDark);
              return (
                <View key={cat.id} style={cat.archived_at ? { opacity: 0.55 } : undefined}>
                  <ListRow
                    left={
                      <View style={[styles.iconBadge, { backgroundColor: pair.soft }]}>
                        <CategoryIcon name={cat.icon} size={18} color={pair.fg} />
                      </View>
                    }
                    title={cat.name}
                    subtitle={cat.archived_at ? 'Archivada' : undefined}
                    right={
                      <View style={[styles.rowLeft, { gap: spacing.sm }]}>
                        <Pressable
                          onPress={() => {
                            setEditingId(cat.id);
                            setName(cat.name);
                            setSelectedIcon(cat.icon);
                            setSelectedColor(cat.color);
                            setError(null);
                            setCreateOpen(true);
                          }}
                          hitSlop={8}
                          accessibilityRole="button"
                          accessibilityLabel={`Editar ${cat.name}`}
                        >
                          <PencilSimple size={16} color={colors.inkMuted} />
                        </Pressable>
                        {cat.archived_at ? (
                          <Pressable
                            onPress={() => archive(cat.id, false)}
                            hitSlop={8}
                            accessibilityRole="button"
                            accessibilityLabel={`Reactivar ${cat.name}`}
                          >
                            <Text variant="caption" color="primary">
                              {es.settings.categories.unarchiveBtn}
                            </Text>
                          </Pressable>
                        ) : (
                          <Pressable
                            onPress={() => setArchiveTargetId(cat.id)}
                            hitSlop={8}
                            accessibilityRole="button"
                            accessibilityLabel={`Archivar ${cat.name}`}
                          >
                            <Archive size={16} color={colors.inkMuted} />
                          </Pressable>
                        )}
                      </View>
                    }
                  />
                </View>
              );
            })}
          </Card>
        )}
      </ScrollView>

      <Sheet visible={createOpen} onClose={() => setCreateOpen(false)}>
        <View style={{ gap: spacing.md }}>
          <Text variant="heading">
            {editingId ? 'Editar categoría' : es.settings.categories.newBtn}
          </Text>
          <TextField
            label={es.settings.categories.nameLabel}
            placeholder={es.settings.categories.namePlaceholder}
            value={name}
            onChangeText={setName}
            error={error ?? undefined}
          />
          <Text variant="label" color="inkMuted">
            Ícono
          </Text>
          <View style={[styles.colorsWrap, { gap: spacing.xs }]}>
            {AVAILABLE_CATEGORY_ICONS.map((iconName) => {
              const active = selectedIcon === iconName;
              const pair = resolveCategoryPair(selectedColor, isDark);
              return (
                <Pressable
                  key={iconName}
                  onPress={() => setSelectedIcon(iconName)}
                  accessibilityRole="button"
                  accessibilityLabel={`Ícono ${iconName}`}
                  style={[
                    styles.iconOption,
                    {
                      backgroundColor: active ? pair.soft : colors.surface2,
                      borderColor: active ? pair.fg : 'transparent',
                      borderWidth: active ? 1.5 : 1,
                    },
                  ]}
                >
                  <CategoryIcon
                    name={iconName}
                    size={18}
                    color={active ? pair.fg : colors.inkMuted}
                  />
                </Pressable>
              );
            })}
          </View>

          <Text variant="label" color="inkMuted">
            {es.settings.categories.colorLabel}
          </Text>
          <View style={[styles.colorsWrap, { gap: spacing.sm }]}>
            {categoryColors.map((pair, idx) => {
              const fg = isDark ? pair.dark.fg : pair.light.fg;
              const active = selectedColor === pair.light.fg || selectedColor === fg;
              return (
                <Pressable
                  key={idx}
                  onPress={() => setSelectedColor(pair.light.fg)}
                  style={[
                    styles.colorDot,
                    {
                      backgroundColor: fg,
                      borderWidth: active ? 3 : 0,
                      borderColor: colors.ink,
                    },
                  ]}
                />
              );
            })}
          </View>
          <Button
            label={es.settings.categories.saveBtn}
            size="lg"
            variant="primary"
            disabled={!name.trim()}
            onPress={handleSave}
          />
        </View>
      </Sheet>

      <ConfirmSheet
        visible={archiveTargetId !== null}
        title="¿Archivar categoría?"
        description="Tus movimientos anteriores la conservarán, pero dejará de aparecer al registrar nuevos."
        confirmLabel="Archivar"
        destructive
        onConfirm={() => {
          if (archiveTargetId) archive(archiveTargetId, true);
          setArchiveTargetId(null);
        }}
        onCancel={() => setArchiveTargetId(null)}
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
  iconBadge: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  colorDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
  },
  iconOption: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
