export const lightColors = {
  bg: '#FBF5EE',
  surface: '#FFFDF9',
  surface2: '#F3EADF',
  border: '#E6D9C8',
  ink: '#2B1D14',
  inkMuted: '#7A6656',
  primary: '#B5562F',
  primaryPressed: '#9A4626',
  onPrimary: '#FFFFFF',
  primarySoft: '#F1D9C9',
  income: '#5B6B3A',
  incomeSoft: '#E4E8D3',
  warning: '#B7791F',
  danger: '#B23A2E',
  glassSurface: 'rgba(255, 253, 249, 0.78)',
  glassSurfacePressed: 'rgba(243, 234, 223, 0.90)',
  glassBorder: 'rgba(255, 255, 255, 0.88)',
} as const;

export const darkColors = {
  bg: '#1A1411',
  surface: '#241C18',
  surface2: '#2E241F',
  border: '#3D312A',
  ink: '#F5EDE4',
  inkMuted: '#B5A496',
  primary: '#E07A4F',
  primaryPressed: '#C9663D',
  onPrimary: '#1A1411',
  primarySoft: '#3F2619',
  income: '#A3B56B',
  incomeSoft: '#2C3220',
  warning: '#E0A54A',
  danger: '#E5695B',
  glassSurface: 'rgba(36, 28, 24, 0.78)',
  glassSurfacePressed: 'rgba(46, 36, 31, 0.90)',
  glassBorder: 'rgba(245, 237, 228, 0.16)',
} as const;

export type ThemeColors = {
  readonly [K in keyof typeof lightColors]: string;
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  screen: 20,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const radii = {
  button: 14,
  card: 20,
  sheet: 28,
  chip: 999,
} as const;

export const fontFamilies = {
  display: 'Fraunces_600SemiBold',
  regular: 'Figtree_400Regular',
  medium: 'Figtree_500Medium',
  semibold: 'Figtree_600SemiBold',
  bold: 'Figtree_700Bold',
} as const;

export const typography = {
  amountXl: {
    fontFamily: fontFamilies.display,
    fontSize: 48,
    lineHeight: 52,
  },
  title: {
    fontFamily: fontFamilies.display,
    fontSize: 28,
    lineHeight: 34,
  },
  heading: {
    fontFamily: fontFamilies.bold,
    fontSize: 20,
    lineHeight: 26,
  },
  body: {
    fontFamily: fontFamilies.regular,
    fontSize: 16,
    lineHeight: 24,
  },
  label: {
    fontFamily: fontFamilies.semibold,
    fontSize: 14,
    lineHeight: 20,
  },
  caption: {
    fontFamily: fontFamilies.medium,
    fontSize: 12,
    lineHeight: 16,
  },
} as const;

export type TypographyVariant = keyof typeof typography;
