import {
  Airplane,
  Bank,
  Barbell,
  BookOpen,
  Briefcase,
  Bus,
  Car,
  Coffee,
  Cookie,
  CreditCard,
  DeviceMobile,
  DotsThreeCircle,
  FilmSlate,
  FirstAidKit,
  ForkKnife,
  GameController,
  Gift,
  GraduationCap,
  Heart,
  House,
  Laptop,
  Lightbulb,
  Lightning,
  Money,
  MusicNote,
  PawPrint,
  PiggyBank,
  Receipt,
  ShoppingBag,
  ShoppingCart,
  Storefront,
  Target,
  Television,
  TShirt,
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
