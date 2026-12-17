import { router } from 'expo-router';
import {
  ArrowRight,
  ChartPieSlice,
  Lightning,
  PiggyBank,
  ShieldCheck,
  Sparkle,
  WifiSlash,
} from 'phosphor-react-native';
import React, { useEffect, useRef, useState } from 'react';
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { es } from '@/i18n/es';
import { useTheme } from '@/theme';
import { Button, NumisLogo, ProgressBar, TerracotaBackdrop, Text } from '@/ui';

interface IntroSlide {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
}

const SLIDES: IntroSlide[] = [
  {
    id: 'fast',
    badge: 'Tu plata, sin enredos',
    title: es.auth.welcome.tagline,
    subtitle: es.auth.welcome.subtitle,
  },
  {
    id: 'smart',
    badge: 'Claridad todos los días',
    title: 'Sabe cuánto puedes gastar hoy',
    subtitle:
      'Calculamos tu disponible diario, tus presupuestos y los gastos hormiga sin que hagas cuentas.',
  },
  {
    id: 'goals',
    badge: 'Ahorro automático',
    title: 'Cumple tus metas sin sentirlo',
    subtitle:
      'Activa el redondeo automático, organiza tus bolsillos y protege tus saldos con el modo bolsillo.',
  },
];

function SlideVisual({ slideId }: { slideId: string }) {
  const { colors, radii, spacing } = useTheme();
  const reducedMotion = useReducedMotion();
  const cardScale = useSharedValue(reducedMotion ? 1 : 0.95);
  const cardOpacity = useSharedValue(reducedMotion ? 1 : 0);
  const floatY = useSharedValue(reducedMotion ? 0 : 10);

  useEffect(() => {
    if (reducedMotion) return;
    cardOpacity.set(withTiming(1, { duration: 400, easing: Easing.out(Easing.quad) }));
    cardScale.set(withSpring(1, { damping: 20, stiffness: 220 }));
    floatY.set(withDelay(60, withSpring(0, { damping: 22, stiffness: 200 })));
  }, [reducedMotion, cardOpacity, cardScale, floatY]);

  const cardStyle = useAnimatedStyle(() => ({
    opacity: cardOpacity.value,
    transform: [{ translateY: floatY.value }, { scale: cardScale.value }],
  }));

  if (slideId === 'smart') {
    return (
      <Animated.View style={[styles.showcaseWrap, cardStyle]}>
        <View style={[styles.glowOrb, { backgroundColor: colors.incomeSoft, opacity: 0.7 }]} />
        <View
          style={[
            styles.heroCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: radii.sheet,
              padding: spacing.xl,
              gap: spacing.md,
            },
          ]}
        >
          <View style={styles.heroCardHeader}>
            <View style={[styles.pillTag, { backgroundColor: colors.incomeSoft, borderRadius: radii.chip }]}>
              <Text variant="micro" color="income">
                Disponible hoy
              </Text>
            </View>
            <ChartPieSlice size={20} weight="duotone" color={colors.primary} />
          </View>

          <View style={{ gap: 2 }}>
            <Text variant="amountXl" color="ink" tabularNums numberOfLines={1} adjustsFontSizeToFit>
              $ 48.500
            </Text>
            <Text variant="caption" color="inkMuted">
              Para gastar hoy sin descuadrar tu mes
            </Text>
          </View>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <View style={{ gap: 6 }}>
            <View style={styles.previewRow}>
              <Text variant="caption" color="inkMuted">
                Presupuesto · Comida
              </Text>
              <Text variant="caption" color="primary" tabularNums>
                62% usado
              </Text>
            </View>
            <ProgressBar progress={0.62} color={colors.primary} />
          </View>
        </View>
      </Animated.View>
    );
  }

  if (slideId === 'goals') {
    return (
      <Animated.View style={[styles.showcaseWrap, cardStyle]}>
        <View style={[styles.glowOrb, { backgroundColor: colors.primarySoft, opacity: 0.65 }]} />
        <View
          style={[
            styles.heroCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: radii.sheet,
              padding: spacing.xl,
              gap: spacing.md,
            },
          ]}
        >
          <View style={styles.heroCardHeader}>
            <View style={[styles.pillTag, { backgroundColor: colors.primarySoft, borderRadius: radii.chip }]}>
              <Text variant="micro" color="primary">
                Metas y redondeo
              </Text>
            </View>
            <PiggyBank size={20} weight="duotone" color={colors.primary} />
          </View>

          <View style={{ gap: 6 }}>
            <View style={styles.previewRow}>
              <Text variant="heading" color="ink" numberOfLines={1}>
                Meta · Viaje
              </Text>
              <Text variant="heading" color="income" tabularNums>
                68%
              </Text>
            </View>
            <ProgressBar progress={0.68} color={colors.income} />
            <Text variant="caption" color="inkMuted" tabularNums>
              $ 680.000 de $ 1.000.000
            </Text>
          </View>

          <View style={[styles.pillarsRow, { gap: spacing.xs }]}>
            <View
              style={[
                styles.pillarChip,
                { backgroundColor: colors.incomeSoft, borderRadius: radii.chip, paddingHorizontal: spacing.sm, paddingVertical: 6 },
              ]}
            >
              <Sparkle size={14} weight="duotone" color={colors.income} />
              <Text variant="micro" color="ink">
                Redondeo automático
              </Text>
            </View>
            <View
              style={[
                styles.pillarChip,
                { backgroundColor: colors.surface2, borderRadius: radii.chip, paddingHorizontal: spacing.sm, paddingVertical: 6 },
              ]}
            >
              <ShieldCheck size={14} weight="duotone" color={colors.primary} />
              <Text variant="micro" color="ink">
                Modo bolsillo
              </Text>
            </View>
          </View>
        </View>
      </Animated.View>
    );
  }

  const pillars = [
    { Icon: Lightning, label: 'En 3 segundos', color: colors.primary, bg: colors.primarySoft },
    { Icon: WifiSlash, label: 'Sin internet', color: colors.income, bg: colors.incomeSoft },
    { Icon: ShieldCheck, label: 'Solo en tu celular', color: colors.ink, bg: colors.surface2 },
  ] as const;

  return (
    <Animated.View style={[styles.showcaseWrap, cardStyle]}>
      <View style={[styles.glowOrb, { backgroundColor: colors.primarySoft, opacity: 0.65 }]} />
      <View
        style={[
          styles.heroCard,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderRadius: radii.sheet,
            padding: spacing.xl,
            gap: spacing.lg,
          },
        ]}
      >
        <View style={styles.heroCardHeader}>
          <View style={[styles.pillTag, { backgroundColor: colors.primarySoft, borderRadius: radii.chip }]}>
            <Text variant="micro" color="primary">
              Tu plata, sin enredos
            </Text>
          </View>
          <View style={[styles.dotCluster, { gap: 5 }]}>
            <View style={[styles.dot, { backgroundColor: colors.primary }]} />
            <View style={[styles.dot, { backgroundColor: colors.income }]} />
          </View>
        </View>

        <View style={{ gap: 6 }}>
          <Text variant="caption" color="inkMuted">
            Ejemplo de registro rápido
          </Text>
          <View style={styles.previewRow}>
            <View style={{ flex: 1 }}>
              <Text variant="heading" color="ink" numberOfLines={1}>
                Café y panadería
              </Text>
              <Text variant="caption" color="inkMuted" numberOfLines={1}>
                Efectivo · Hoy
              </Text>
            </View>
            <Text variant="heading" color="ink" tabularNums>
              −$ 12.500
            </Text>
          </View>
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <View style={styles.previewRow}>
            <View style={{ flex: 1 }}>
              <Text variant="heading" color="ink" numberOfLines={1}>
                Meta · Viaje
              </Text>
              <Text variant="caption" color="income" numberOfLines={1}>
                Redondeo automático
              </Text>
            </View>
            <Text variant="heading" color="income" tabularNums>
              +$ 2.500
            </Text>
          </View>
        </View>

        <View style={[styles.pillarsRow, { gap: spacing.xs }]}>
          {pillars.map(({ Icon, label, color, bg }) => (
            <View
              key={label}
              style={[
                styles.pillarChip,
                { backgroundColor: bg, borderRadius: radii.chip, paddingHorizontal: spacing.sm, paddingVertical: 6 },
              ]}
            >
              <Icon size={14} weight="duotone" color={color} />
              <Text variant="micro" color="ink" numberOfLines={1}>
                {label}
              </Text>
            </View>
          ))}
        </View>
      </View>
    </Animated.View>
  );
}

/**
 * Extended 3-step welcome intro: swipeable highlights + brand showcase + clear CTAs.
 */
export default function WelcomeScreen() {
  const { colors, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const slideWidth = Math.min(width - spacing.screen * 2, 420);
  const listRef = useRef<FlatList<IntroSlide>>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const handleScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const idx = Math.round(e.nativeEvent.contentOffset.x / Math.max(1, slideWidth));
    setActiveIndex(Math.max(0, Math.min(SLIDES.length - 1, idx)));
  };

  const goToSlide = (idx: number) => {
    setActiveIndex(idx);
    listRef.current?.scrollToIndex({ index: idx, animated: true });
  };

  const isLast = activeIndex === SLIDES.length - 1;

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      <TerracotaBackdrop />
      <ScrollView
        bounces={false}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + spacing.lg,
            paddingBottom: Math.max(insets.bottom, spacing.xl),
            paddingHorizontal: spacing.screen,
            gap: spacing.lg,
          },
        ]}
      >
        {/* Top brand bar + step skip */}
        <View style={styles.topHeader}>
          <View style={[styles.brandRow, { gap: spacing.sm, flex: 1 }]}>
            <NumisLogo size={42} />
            <View style={{ flex: 1 }}>
              <Text variant="heading" color="ink" numberOfLines={1}>
                {es.auth.welcome.brand}
              </Text>
              <Text variant="micro" color="inkMuted" numberOfLines={1}>
                Finanzas personales offline-first
              </Text>
            </View>
          </View>

          {!isLast ? (
            <Pressable
              onPress={() => goToSlide(SLIDES.length - 1)}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Ir al final de la introducción"
            >
              <Text variant="label" color="primary">
                Saltar
              </Text>
            </Pressable>
          ) : null}
        </View>

        {/* Swipeable 3-slide carousel */}
        <View style={{ alignItems: 'center', gap: spacing.md }}>
          <FlatList
            ref={listRef}
            data={SLIDES}
            keyExtractor={(item) => item.id}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            snapToInterval={slideWidth}
            decelerationRate="fast"
            style={{ width: slideWidth }}
            onMomentumScrollEnd={handleScrollEnd}
            renderItem={({ item }) => (
              <View style={[styles.slideItem, { width: slideWidth, gap: spacing.lg }]}>
                <SlideVisual slideId={item.id} />
                <View style={{ gap: spacing.xs, alignItems: 'center' }}>
                  <Text variant="title" style={styles.centered}>
                    {item.title}
                  </Text>
                  <Text variant="body" color="inkMuted" style={[styles.centered, styles.subtitle]}>
                    {item.subtitle}
                  </Text>
                </View>
              </View>
            )}
          />

          {/* Pagination dots */}
          <View style={[styles.dotsRow, { gap: 8 }]}>
            {SLIDES.map((s, idx) => {
              const active = idx === activeIndex;
              return (
                <Pressable
                  key={s.id}
                  onPress={() => goToSlide(idx)}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={`Paso ${idx + 1} de ${SLIDES.length}`}
                  style={[
                    styles.pageDot,
                    {
                      width: active ? 22 : 8,
                      backgroundColor: active ? colors.primary : colors.border,
                    },
                  ]}
                />
              );
            })}
          </View>
        </View>

        {/* Bottom CTAs */}
        <View style={{ gap: spacing.xs }}>
          {!isLast ? (
            <Button
              label="Siguiente"
              variant="primary"
              size="lg"
              icon={<ArrowRight size={18} weight="bold" color={colors.onPrimary} />}
              onPress={() => goToSlide(activeIndex + 1)}
            />
          ) : (
            <Button
              label="Crear cuenta"
              variant="primary"
              size="lg"
              icon={<ArrowRight size={18} weight="bold" color={colors.onPrimary} />}
              onPress={() => router.push('/(auth)/registro' as never)}
            />
          )}
          <Button
            label={es.auth.welcome.haveAccount}
            variant="ghost"
            size="md"
            onPress={() => router.push('/(auth)/login' as never)}
          />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
    justifyContent: 'space-between',
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  slideItem: {
    alignItems: 'center',
    paddingVertical: 4,
  },
  showcaseWrap: {
    width: '100%',
    position: 'relative',
    alignItems: 'center',
  },
  glowOrb: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    top: -18,
  },
  heroCard: {
    width: '100%',
    borderWidth: 1,
    shadowColor: '#2B1D14',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.08,
    shadowRadius: 24,
    elevation: 4,
  },
  heroCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pillTag: {
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  dotCluster: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: 4,
  },
  pillarsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  pillarChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageDot: {
    height: 8,
    borderRadius: 4,
  },
  centered: {
    textAlign: 'center',
  },
  subtitle: {
    maxWidth: 330,
  },
});
