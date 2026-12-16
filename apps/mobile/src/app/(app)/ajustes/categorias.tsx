import { router } from 'expo-router';
import { Archive, ArrowLeft, PencilSimple, Plus } from 'phosphor-react-native';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useCategories } from '@/features/transactions/hooks';
import { es } from '@/i18n/es';
import { categoryColors, useTheme } from '@/theme';
import {
  Button,
  Card,
  CategoryIcon,
  Chip,
  Sheet,
  Skeleton,
  TerracotaBackdrop,
  Text,
  TextField,
  resolveCategoryPair,
} from '@/ui';

export default function CategoriesScreen() {
  const { colors, isDark, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const [kind, setKind] = useState<'expense' | 'income'>('expense');
  const { categories, create, update, archive } = useCategories(kind, { includeArchived: true });

  const [createOpen, setCreateOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [selectedColor, setSelectedColor] = useState<string>(categoryColors[0].light.fg);
  const [error, setError] = useState<string | null>(null);

  const handleSave = () => {
    if (!name.trim()) return;
    try {
      if (editingId) {
        update(editingId, { name: name.trim(), color: selectedColor });
      } else {
        create({
          name: name.trim(),
          icon: kind === 'income' ? 'Briefcase' : 'Tag',
          color: selectedColor,
        });
      }
      setName('');
      setEditingId(null);
      setError(null);
      setCreateOpen(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo guardar');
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
        <Pressable
          onPress={() => router.back()}
          hitSlop={10}
          style={[styles.backBtn, { gap: spacing.xs }]}
        >
          <ArrowLeft size={20} color={colors.ink} />
          <Text variant="title">{es.settings.categories.title}</Text>
        </Pressable>

        <View style={[styles.row, { gap: spacing.xs }]}>
          <Chip
            label={es.movements.filterExpense}
            selected={kind === 'expense'}
            onPress={() => setKind('expense')}
          />
          <Chip
            label={es.movements.filterIncome}
            selected={kind === 'income'}
            onPress={() => setKind('income')}
          />
        </View>

        <Button
          label={es.settings.categories.newBtn}
          variant="primary"
          onPress={() => {
            setEditingId(null);
            setName('');
            setSelectedColor(categoryColors[0].light.fg);
            setCreateOpen(true);
          }}
          icon={<Plus size={18} color={colors.onPrimary} />}
        />

        {categories === undefined ? (
          <Card style={{ gap: spacing.sm }}>
            <Skeleton height={44} />
            <Skeleton height={44} />
          </Card>
        ) : (
          <Card style={{ gap: spacing.sm }}>
            {categories.map((cat) => {
              const pair = resolveCategoryPair(cat.color, isDark);
              return (
                <View key={cat.id} style={[styles.catRow, cat.archived_at ? { opacity: 0.55 } : undefined]}>
                  <View style={[styles.rowLeft, { gap: spacing.sm }]}>
                    <View style={[styles.iconBadge, { backgroundColor: pair.soft }]}>
                      <CategoryIcon name={cat.icon} size={18} color={pair.fg} />
                    </View>
                    <Text variant="label">{cat.name}</Text>
                  </View>

                  <View style={[styles.rowLeft, { gap: spacing.sm }]}>
                    {!cat.archived_at ? (
                      <Pressable
                        onPress={() => {
                          setEditingId(cat.id);
                          setName(cat.name);
                          setSelectedColor(cat.color);
                          setError(null);
                          setCreateOpen(true);
                        }}
                        hitSlop={8}
                      >
                        <PencilSimple size={18} color={colors.inkMuted} />
                      </Pressable>
                    ) : null}
                    <Pressable onPress={() => archive(cat.id, !cat.archived_at)} hitSlop={8}>
                      {cat.archived_at ? (
                        <Text variant="caption" color="primary">
                          {es.settings.categories.unarchiveBtn}
                        </Text>
                      ) : (
                        <Archive size={18} color={colors.inkMuted} />
                      )}
                    </Pressable>
                  </View>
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
            {es.settings.categories.colorLabel}
          </Text>
          <View style={[styles.colorsWrap, { gap: spacing.xs }]}>
            {categoryColors.map((c) => {
              const active = selectedColor === c.light.fg;
              return (
                <Pressable
                  key={c.id}
                  onPress={() => setSelectedColor(c.light.fg)}
                  style={[
                    styles.colorDot,
                    {
                      backgroundColor: isDark ? c.dark.fg : c.light.fg,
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
            variant="primary"
            disabled={!name.trim()}
            onPress={handleSave}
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
  },
  catRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  colorDot: {
    width: 32,
    height: 32,
    borderRadius: 16,
  },
});
