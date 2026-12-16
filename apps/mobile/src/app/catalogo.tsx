import { router } from 'expo-router';
import { Bus, Coffee, ForkKnife, Moon, ShoppingCart, Sun, Wallet } from 'phosphor-react-native';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { es } from '@/i18n/es';
import { getCategoryColor, useTheme } from '@/theme';
import { AmountText, Button, Card, Chip, NumisLogo, Sheet, TerracotaBackdrop, Text, Toast } from '@/ui';

const DEMO_CHIPS = [
  { id: 'transport', label: 'Transporte', Icon: Bus },
  { id: 'food', label: 'Comida', Icon: ForkKnife },
  { id: 'coffee', label: 'Tinto', Icon: Coffee },
  { id: 'market', label: 'Mercado', Icon: ShoppingCart },
] as const;

export default function CatalogScreen() {
  const { colors, spacing, categoryColors, isDark, setMode } = useTheme();
  const insets = useSafeAreaInsets();

  const [selectedChip, setSelectedChip] = useState<string>('transport');
  const [sheetVisible, setSheetVisible] = useState(false);
  const [toastVisible, setToastVisible] = useState(false);

  const toggleTheme = () => {
    setMode(isDark ? 'light' : 'dark');
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      <TerracotaBackdrop />
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + spacing.lg,
          paddingBottom: insets.bottom + spacing.xxxl + spacing.xl,
          paddingHorizontal: spacing.screen,
          gap: spacing.xl,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerRow}>
          <NumisLogo size={44} />
          <View style={styles.headerText}>
            <Text variant="title">{es.catalog.title}</Text>
            <Text variant="body" color="inkMuted">
              {es.catalog.subtitle}
            </Text>
          </View>

          <Chip
            label={isDark ? es.catalog.themeLight : es.catalog.themeDark}
            selected={isDark}
            onPress={toggleTheme}
            accessibilityLabel={es.catalog.themeHint}
            icon={
              isDark ? (
                <Sun size={18} weight="duotone" color={colors.primary} />
              ) : (
                <Moon size={18} weight="duotone" color={colors.ink} />
              )
            }
          />
        </View>

        <Button
          label={es.catalog.previewAuth}
          variant="primary"
          onPress={() => router.push('/(auth)' as never)}
        />

        <Card style={{ gap: spacing.sm }}>
          <Text variant="label" color="inkMuted">
            {es.catalog.amountsSection}
          </Text>
          <AmountText amount={1284500} type="neutral" variant="amountXl" />
          <View style={styles.amountRow}>
            <AmountText amount={3200} type="expense" variant="heading" />
            <AmountText amount={1500000} type="income" variant="heading" />
          </View>
        </Card>

        <Card style={{ gap: spacing.sm }}>
          <Text variant="label" color="inkMuted">
            {es.catalog.typographySection}
          </Text>
          <Text variant="title">Título Plus Jakarta Sans 26</Text>
          <Text variant="heading">Encabezado Plus Jakarta Sans 18</Text>
          <Text variant="subtitle">Subtítulo Plus Jakarta Sans 15</Text>
          <Text variant="body">Cuerpo Plus Jakarta Sans 15 · Cálida, cercana y tranquila.</Text>
          <Text variant="label">Etiqueta Plus Jakarta Sans 14</Text>
          <Text variant="caption" color="inkMuted">
            Pie de nota Plus Jakarta Sans 12
          </Text>
          <Text variant="micro" color="inkMuted">
            MICRO PLUS JAKARTA SANS 11
          </Text>
        </Card>

        <Card style={{ gap: spacing.md }}>
          <Text variant="label" color="inkMuted">
            {es.catalog.buttonsSection}
          </Text>
          <Button label={es.catalog.primaryBtn} variant="primary" onPress={() => setToastVisible(true)} />
          <Button label={es.catalog.secondaryBtn} variant="secondary" onPress={() => setSheetVisible(true)} />
          <Button label={es.catalog.ghostBtn} variant="ghost" onPress={() => {}} />
          <Button label={es.catalog.disabledBtn} variant="primary" disabled onPress={() => {}} />
        </Card>

        <Card style={{ gap: spacing.md }}>
          <Text variant="label" color="inkMuted">
            {es.catalog.chipsSection}
          </Text>
          <View style={[styles.chipsWrap, { gap: spacing.sm }]}>
            {DEMO_CHIPS.map(({ id, label, Icon }) => {
              const isSelected = selectedChip === id;
              return (
                <Chip
                  key={id}
                  label={label}
                  selected={isSelected}
                  onPress={() => setSelectedChip(id)}
                  icon={
                    <Icon
                      size={18}
                      weight={isSelected ? 'duotone' : 'regular'}
                      color={isSelected ? colors.primary : colors.ink}
                    />
                  }
                />
              );
            })}
          </View>
        </Card>

        <Card style={{ gap: spacing.md }}>
          <Text variant="label" color="inkMuted">
            {es.catalog.cardsSection}
          </Text>
          <View style={[styles.swatchesWrap, { gap: spacing.sm }]}>
            {categoryColors.map((cat) => {
              const pair = getCategoryColor(cat.id, isDark);
              return (
                <View
                  key={cat.id}
                  style={[
                    styles.swatch,
                    {
                      backgroundColor: pair.soft,
                      borderRadius: 12,
                      paddingHorizontal: spacing.md,
                      paddingVertical: spacing.sm,
                    },
                  ]}
                >
                  <Wallet size={16} weight="duotone" color={pair.fg} />
                  <Text variant="caption" style={{ color: pair.fg }}>
                    {cat.label}
                  </Text>
                </View>
              );
            })}
          </View>
        </Card>

        <Card style={{ gap: spacing.md }}>
          <Text variant="label" color="inkMuted">
            {es.catalog.overlaysSection}
          </Text>
          <Button
            label={es.catalog.openSheet}
            variant="secondary"
            onPress={() => setSheetVisible(true)}
          />
          <Button
            label={es.catalog.showToast}
            variant="primary"
            onPress={() => setToastVisible(true)}
          />
        </Card>
      </ScrollView>

      <Sheet visible={sheetVisible} onClose={() => setSheetVisible(false)} title={es.catalog.sheetTitle}>
        <Text variant="body" color="inkMuted" style={{ marginBottom: spacing.lg }}>
          {es.catalog.sheetBody}
        </Text>
        <Button label={es.catalog.sheetAction} onPress={() => setSheetVisible(false)} />
      </Sheet>

      <Toast
        visible={toastVisible}
        message={es.catalog.toastSaved}
        actionLabel={es.common.undo}
        onAction={() => {}}
        onDismiss={() => setToastVisible(false)}
      />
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
    gap: 12,
  },
  headerText: {
    flex: 1,
    gap: 4,
  },
  switchBox: {
    alignItems: 'flex-end',
    gap: 4,
  },
  amountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  swatchesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  swatch: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
});
