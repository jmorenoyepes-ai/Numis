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
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
} as const;

export const typography = {
  amountXl: {
    fontFamily: fontFamilies.semibold,
    fontSize: 44,
    lineHeight: 48,
    letterSpacing: -1.3,
  },
  title: {
    fontFamily: fontFamilies.semibold,
    fontSize: 26,
    lineHeight: 32,
    letterSpacing: -0.65,
  },
  heading: {
    fontFamily: fontFamilies.semibold,
    fontSize: 18,
    lineHeight: 24,
    letterSpacing: -0.27,
  },
  subtitle: {
    fontFamily: fontFamilies.medium,
    fontSize: 15,
    lineHeight: 22,
    letterSpacing: -0.15,
  },
  body: {
    fontFamily: fontFamilies.regular,
    fontSize: 15,
    lineHeight: 22,
    letterSpacing: 0,
  },
  label: {
    fontFamily: fontFamilies.medium,
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 0,
  },
  caption: {
    fontFamily: fontFamilies.regular,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.12,
  },
  micro: {
    fontFamily: fontFamilies.medium,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 0.22,
  },
} as const;

export type TypographyVariant = keyof typeof typography;
