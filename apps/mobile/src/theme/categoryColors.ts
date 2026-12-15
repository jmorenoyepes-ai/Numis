export interface CategoryColorPair {
  readonly id: string;
  readonly label: string;
  readonly light: {
    readonly fg: string;
    readonly soft: string;
  };
  readonly dark: {
    readonly fg: string;
    readonly soft: string;
  };
}

/**
 * 12 earthy, muted category colors for Terracota design system.
 * Each foreground meets AA contrast (>= 4.5:1) against bg/surface and its soft tint.
 */
export const categoryColors: readonly CategoryColorPair[] = [
  {
    id: 'arcilla',
    label: 'Arcilla',
    light: { fg: '#9A4322', soft: '#F4DDD2' },
    dark: { fg: '#E88B66', soft: '#3D251C' },
  },
  {
    id: 'oliva',
    label: 'Oliva',
    light: { fg: '#4D5D30', soft: '#E4E9D5' },
    dark: { fg: '#A8BC74', soft: '#2B321F' },
  },
  {
    id: 'ocre',
    label: 'Ocre',
    light: { fg: '#8A5A14', soft: '#F5E7CE' },
    dark: { fg: '#E0AA58', soft: '#3A2C1A' },
  },
  {
    id: 'salvia',
    label: 'Salvia',
    light: { fg: '#396354', soft: '#DCEAE4' },
    dark: { fg: '#7EC0A8', soft: '#1F312B' },
  },
  {
    id: 'ciruela',
    label: 'Ciruela',
    light: { fg: '#6F405B', soft: '#EFE0E9' },
    dark: { fg: '#CFA0BC', soft: '#34232D' },
  },
  {
    id: 'pizarra',
    label: 'Pizarra',
    light: { fg: '#455463', soft: '#E0E6EC' },
    dark: { fg: '#9DB1C4', soft: '#232B33' },
  },
  {
    id: 'arena',
    label: 'Arena',
    light: { fg: '#735B3E', soft: '#EFE7DC' },
    dark: { fg: '#CBB190', soft: '#332A20' },
  },
  {
    id: 'ladrillo',
    label: 'Ladrillo',
    light: { fg: '#9B382D', soft: '#F5DCD9' },
    dark: { fg: '#E57D70', soft: '#3E211E' },
  },
  {
    id: 'musgo',
    label: 'Musgo',
    light: { fg: '#3E5E3F', soft: '#DCE8DC' },
    dark: { fg: '#8BB88C', soft: '#213022' },
  },
  {
    id: 'cobre',
    label: 'Cobre',
    light: { fg: '#8D4D28', soft: '#F3E1D4' },
    dark: { fg: '#DF9468', soft: '#3B271B' },
  },
  {
    id: 'lavanda-gris',
    label: 'Lavanda gris',
    light: { fg: '#574F6E', soft: '#E5E2EE' },
    dark: { fg: '#B5ACCF', soft: '#282534' },
  },
  {
    id: 'petroleo',
    label: 'Petróleo',
    light: { fg: '#2F5B66', soft: '#D9E8EC' },
    dark: { fg: '#7AB9C8', soft: '#1C2E33' },
  },
] as const;

export function getCategoryColor(id: string, isDark: boolean): { fg: string; soft: string } {
  const found = categoryColors.find((c) => c.id === id) ?? categoryColors[0];
  return isDark ? found.dark : found.light;
}
