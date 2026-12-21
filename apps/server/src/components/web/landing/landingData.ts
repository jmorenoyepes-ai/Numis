/** Datos de muestra de la portada (no son de ningún usuario). */

export const WEEK_SNAPSHOTS = [
  {
    label: 'Esta semana',
    bars: [
      { day: 'L', inc: 22, exp: 48 },
      { day: 'M', inc: 0, exp: 64 },
      { day: 'M', inc: 88, exp: 36 },
      { day: 'J', inc: 16, exp: 52 },
      { day: 'V', inc: 38, exp: 76 },
      { day: 'S', inc: 24, exp: 44 },
      { day: 'D', inc: 10, exp: 28 },
    ],
  },
  {
    label: 'Semana pasada',
    bars: [
      { day: 'L', inc: 42, exp: 30 },
      { day: 'M', inc: 15, exp: 52 },
      { day: 'M', inc: 60, exp: 44 },
      { day: 'J', inc: 0, exp: 68 },
      { day: 'V', inc: 74, exp: 58 },
      { day: 'S', inc: 18, exp: 82 },
      { day: 'D', inc: 32, exp: 22 },
    ],
  },
  {
    label: 'Inicio de mes',
    bars: [
      { day: 'L', inc: 92, exp: 35 },
      { day: 'M', inc: 12, exp: 40 },
      { day: 'M', inc: 28, exp: 62 },
      { day: 'J', inc: 45, exp: 38 },
      { day: 'V', inc: 20, exp: 54 },
      { day: 'S', inc: 65, exp: 48 },
      { day: 'D', inc: 14, exp: 30 },
    ],
  },
];

export const ROUNDUP_SAMPLES = [
  { label: 'Café', spent: 12_500, rounded: 15_000 },
  { label: 'Almuerzo', spent: 18_300, rounded: 20_000 },
  { label: 'Mercado', spent: 43_700, rounded: 45_000 },
];

export const DONUT_SNAPSHOTS = [
  {
    label: 'Este mes',
    slices: [
      { label: 'Comida', pct: 38, color: 'var(--primary)' },
      { label: 'Transporte', pct: 24, color: 'var(--income)' },
      { label: 'Hogar', pct: 22, color: 'var(--warning)' },
      { label: 'Otros', pct: 16, color: 'var(--ink-muted)' },
    ],
  },
  {
    label: 'Mes pasado',
    slices: [
      { label: 'Comida', pct: 31, color: 'var(--primary)' },
      { label: 'Transporte', pct: 19, color: 'var(--income)' },
      { label: 'Hogar', pct: 34, color: 'var(--warning)' },
      { label: 'Otros', pct: 16, color: 'var(--ink-muted)' },
    ],
  },
  {
    label: 'Promedio',
    slices: [
      { label: 'Comida', pct: 44, color: 'var(--primary)' },
      { label: 'Transporte', pct: 28, color: 'var(--income)' },
      { label: 'Hogar', pct: 18, color: 'var(--warning)' },
      { label: 'Otros', pct: 10, color: 'var(--ink-muted)' },
    ],
  },
];

// Íconos de trazo (24×24), dibujados a mano para no sumar librerías a la web.
export const FEATURES = [
  {
    title: 'Funciona sin internet',
    text: 'Anota donde estés. Lo que registres se guarda en tu celular y se sube cuando vuelve la señal.',
    icon: 'M2 8.5a15 15 0 0 1 20 0M5.5 12a10 10 0 0 1 13 0M9 15.5a5 5 0 0 1 6 0M12 19h.01',
  },
  {
    title: 'Registra con la voz',
    text: 'Di "gasté 12 mil en café" y Numis entiende el monto, la categoría y lo guarda.',
    icon: 'M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM19 11a7 7 0 0 1-14 0M12 18v3',
  },
  {
    title: 'Metas con redondeo',
    text: 'Cada gasto se redondea y la diferencia va sola a la meta que elijas.',
    icon: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 12h.01',
  },
  {
    title: 'Celular y web juntos',
    text: 'Entra a la web con el QR de tu celular y ve tus reportes en pantalla grande.',
    icon: 'M3 5h12v10H3zM1 19h16M19 9h3v11h-3z',
  },
] as const;
