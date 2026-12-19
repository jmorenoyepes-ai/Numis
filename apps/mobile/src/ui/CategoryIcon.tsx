import {
  Airplane,
  ArrowUUpLeft,
  Baby,
  Bank,
  Barbell,
  BookOpen,
  Briefcase,
  Bus,
  Car,
  ChartLineUp,
  Coffee,
  Coins,
  Cookie,
  CreditCard,
  DeviceMobile,
  DotsThreeCircle,
  Drop,
  FilmSlate,
  FirstAidKit,
  Flame,
  ForkKnife,
  GameController,
  GasPump,
  Gift,
  GraduationCap,
  HandCoins,
  Heart,
  House,
  Laptop,
  LetterCircleP,
  Lightbulb,
  Lightning,
  Money,
  Moped,
  Motorcycle,
  MusicNote,
  PawPrint,
  PiggyBank,
  Pill,
  Receipt,
  Repeat,
  Scales,
  Scissors,
  ShoppingBag,
  ShoppingCart,
  Storefront,
  TShirt,
  Target,
  Taxi,
  Television,
  Wallet,
  WifiHigh,
  Wrench,
  type IconProps,
} from 'phosphor-react-native';
import React from 'react';

import { categoryColors, useTheme } from '@/theme';

const ICON_MAP: Record<string, React.ComponentType<IconProps>> = {
  ForkKnife,
  Bus,
  ShoppingCart,
  ShoppingBag,
  Cookie,
  Coffee,
  House,
  Lightbulb,
  Lightning,
  WifiHigh,
  FirstAidKit,
  Heart,
  FilmSlate,
  Television,
  MusicNote,
  GameController,
  TShirt,
  BookOpen,
  GraduationCap,
  DeviceMobile,
  DotsThreeCircle,
  Briefcase,
  Storefront,
  Laptop,
  Gift,
  Money,
  Wallet,
  CreditCard,
  Bank,
  PiggyBank,
  Receipt,
  Car,
  Airplane,
  Barbell,
  PawPrint,
  Wrench,
  Target,
  // Hogar y servicios (docs/17 #7): agua, gas, peluquería, droguería, bebé.
  Drop,
  Flame,
  Scissors,
  Pill,
  Baby,
  // Transporte: gasolina, parqueadero, taxi, moto, domicilios.
  GasPump,
  LetterCircleP,
  Taxi,
  Motorcycle,
  Moped,
  // Plata: suscripciones, impuestos, deudas, inversión, propinas, reembolsos.
  Repeat,
  Scales,
  HandCoins,
  ChartLineUp,
  Coins,
  ArrowUUpLeft,
};

export const AVAILABLE_CATEGORY_ICONS = Object.keys(ICON_MAP);

export interface CategoryIconProps {
  name: string;
  size?: number;
  color?: string;
  weight?: IconProps['weight'];
}

/** Resolves a stored Phosphor icon name to its component (duotone by default). */
export function CategoryIcon({ name, size = 20, color, weight = 'duotone' }: CategoryIconProps) {
  const { colors } = useTheme();
  const Icon = ICON_MAP[name] ?? DotsThreeCircle;
  return <Icon size={size} weight={weight} color={color ?? colors.primary} />;
}

/** Maps a stored light-mode hex or palette id to the active light/dark pair. */
export function resolveCategoryPair(colorValue: string, isDark: boolean) {
  const match = categoryColors.find(
    (entry) => entry.id === colorValue || entry.light.fg.toLowerCase() === colorValue.toLowerCase(),
  );
  if (match) {
    return isDark ? match.dark : match.light;
  }
  const fallback = categoryColors[0];
  return isDark ? fallback.dark : fallback.light;
}
