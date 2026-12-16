import {
  Bank,
  BookOpen,
  Briefcase,
  Bus,
  Coffee,
  Cookie,
  CreditCard,
  DeviceMobile,
  DotsThreeCircle,
  FilmSlate,
  FirstAidKit,
  ForkKnife,
  Gift,
  House,
  Laptop,
  Lightbulb,
  Money,
  PiggyBank,
  ShoppingCart,
  Storefront,
  TShirt,
  Wallet,
  type IconProps,
} from 'phosphor-react-native';
import React from 'react';

import { categoryColors, useTheme } from '@/theme';

const ICON_MAP: Record<string, React.ComponentType<IconProps>> = {
  ForkKnife,
  Bus,
  ShoppingCart,
  Cookie,
  Coffee,
  House,
  Lightbulb,
  FirstAidKit,
  FilmSlate,
  TShirt,
  BookOpen,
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
};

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
