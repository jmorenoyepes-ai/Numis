import { Tabs, useRouter } from 'expo-router';
import { ChartBar, House, ListBullets, Plus, Target } from 'phosphor-react-native';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { QuickAddProvider, useQuickAddModal } from '@/features/transactions/QuickAddContext';
import { es } from '@/i18n/es';
import { useTheme } from '@/theme';
import { GlassSurface, Text } from '@/ui';

type TabBarProps = Parameters<NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>>[0];

function GlassTabBar({ state }: TabBarProps) {
  const { colors, radii, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { openQuickAdd } = useQuickAddModal();

  const currentRoute = state.routes[state.index]?.name;
  if (
    currentRoute !== 'index' &&
    currentRoute !== 'movimientos' &&
    currentRoute !== 'reportes' &&
    currentRoute !== 'metas'
  ) {
    return null;
  }

  const leftTabs = [
    { name: 'index', label: es.tabs.home, Icon: House },
    { name: 'movimientos', label: es.tabs.movements, Icon: ListBullets },
  ] as const;

  const rightTabs = [
    { name: 'reportes', label: es.tabs.reports, Icon: ChartBar },
    { name: 'metas', label: es.tabs.goals, Icon: Target },
  ] as const;

  const renderTab = (tab: { name: string; label: string; Icon: typeof House }) => {
    const active = currentRoute === tab.name;
    const color = active ? colors.primary : colors.inkMuted;
    const targetPath = tab.name === 'index' ? '/(app)' : `/(app)/${tab.name}`;
    return (
      <Pressable
        key={tab.name}
        onPress={() => router.navigate(targetPath as never)}
        accessibilityRole="tab"
        accessibilityState={{ selected: active }}
        style={[
          styles.tabItem,
          active ? { backgroundColor: colors.primarySoft, borderRadius: radii.chip } : undefined,
        ]}
      >
        <tab.Icon size={20} weight={active ? 'duotone' : 'regular'} color={color} />
        <Text variant="micro" color={active ? 'primary' : 'inkMuted'}>
          {tab.label}
        </Text>
      </Pressable>
    );
  };

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.barOuter,
        {
          bottom: Math.max(insets.bottom, spacing.md),
          paddingHorizontal: spacing.screen,
        },
      ]}
    >
      <GlassSurface borderRadius={28} intensityVariant="sheet" style={styles.barInner}>
        {leftTabs.map(renderTab)}

        <Pressable
          onPress={() => openQuickAdd('expense')}
          accessibilityRole="button"
          accessibilityLabel={es.tabs.addLabel}
          style={({ pressed }) => [
            styles.plusButton,
            {
              backgroundColor: pressed ? colors.primaryPressed : colors.primary,
            },
          ]}
        >
          <Plus size={26} weight="bold" color={colors.onPrimary} />
        </Pressable>

        {rightTabs.map(renderTab)}
      </GlassSurface>
    </View>
  );
}

export default function AppTabsLayout() {
  return (
    <QuickAddProvider>
      <Tabs
        // "Atrás" from a movement or goal detail returns to the tab it was opened from, not to Inicio.
        backBehavior="history"
        screenOptions={{ headerShown: false }}
        tabBar={(props) => <GlassTabBar {...props} />}
      >
        <Tabs.Screen name="index" />
        <Tabs.Screen name="movimientos" />
        <Tabs.Screen name="reportes" />
        <Tabs.Screen name="metas" />
        <Tabs.Screen name="ajustes" options={{ href: null }} />
        {/* Pregúntale a Numis (HU-90): hidden route, opened from Inicio and Ajustes. */}
        <Tabs.Screen name="asistente" options={{ href: null }} />
        <Tabs.Screen name="movimiento/[id]" options={{ href: null }} />
        <Tabs.Screen name="meta/[id]" options={{ href: null }} />
      </Tabs>
    </QuickAddProvider>
  );
}

const styles = StyleSheet.create({
  barOuter: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  barInner: {
    width: '100%',
    maxWidth: 420,
    height: 70,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 8,
    gap: 4,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    height: 52,
  },
  plusButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 4,
  },
});
