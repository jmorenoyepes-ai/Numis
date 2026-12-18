/**
 * "Registro por voz" (RF-FAST-06, HU-80). The phone turns speech into text; this parser,
 * without AI and offline, understands Colombian ways of saying money:
 * "gasté 5 mil en empanadas", "20 lucas de mercado", "una luca de chicle",
 * "me pagaron un palo y medio", "2.500 de bus". Its result is only a proposal: the user
 * confirms it in the normal form (docs/15 › B3).
 */

export type SpokenType = 'expense' | 'income';

export interface SpokenCategory {
  id: string;
  name: string;
  kind: SpokenType;
}

export interface SpokenMovement {
  /** Whole pesos; null when no amount was understood. */
  amount: number | null;
  type: SpokenType;
  /** Best guess, only among categories of `type`; null if nothing matched. */
  categoryId: string | null;
  /** What the money was for ("empanadas"), capitalized; null if nothing is left. */
  note: string | null;
}

/** Lowercase, no accents, no punctuation except the digit separators. */
export function normalizeSpoken(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[¿?¡!"“”]/g, ' ')
    .replace(/\$/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const UNITS: Record<string, number> = {
  cero: 0, un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8,
  nueve: 9, diez: 10, once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, dieciseis: 16,
  diecisiete: 17, dieciocho: 18, diecinueve: 19, veinte: 20, veintiun: 21, veintiuno: 21,
  veintiuna: 21, veintidos: 22, veintitres: 23, veinticuatro: 24, veinticinco: 25, veintiseis: 26,
  veintisiete: 27, veintiocho: 28, veintinueve: 29, treinta: 30, cuarenta: 40, cincuenta: 50,
  sesenta: 60, setenta: 70, ochenta: 80, noventa: 90, cien: 100, ciento: 100, doscientos: 200,
  doscientas: 200, trescientos: 300, trescientas: 300, cuatrocientos: 400, cuatrocientas: 400,
  quinientos: 500, quinientas: 500, seiscientos: 600, seiscientas: 600, setecientos: 700,
  setecientas: 700, ochocientos: 800, ochocientas: 800, novecientos: 900, novecientas: 900,
};

/** Multipliers, with the Colombian slang: luca = mil, palo = millón. */
const SCALES: Record<string, number> = {
  mil: 1_000, k: 1_000, luca: 1_000, lucas: 1_000, barra: 1_000, barras: 1_000,
  millon: 1_000_000, millones: 1_000_000, palo: 1_000_000, palos: 1_000_000,
};

const HALF = new Set(['medio', 'media']);

/** "5.000", "5,000", "1.250.000", "2,5" → number; null if the token is not a number. */
function digitsValue(token: string): number | null {
  if (!/^\d[\d.,]*$/.test(token)) return null;
  // Thousands separators: groups of exactly 3 digits after the first.
  if (/^\d{1,3}([.,]\d{3})+$/.test(token)) return Number(token.replace(/[.,]/g, ''));
  // Otherwise a decimal ("2,5 mil", "1.5 palos").
  const value = Number(token.replace(',', '.'));
  return Number.isFinite(value) ? value : null;
}

interface AmountMatch {
  amount: number;
  start: number;
  end: number; // exclusive token index
}

/**
 * Reads the longest run of number words/digits/scales starting at `start`.
 * Grammar (enough for how people say prices): (number? scale)* number?, with "y" between
 * tens and units ("treinta y cinco"), "y medio/media" after a scale, "k" glued to digits.
 */
function readAmount(tokens: readonly string[], start: number): AmountMatch | null {
  let total = 0; // closed by a scale
  let current: number | null = null; // pending value before a scale
  let lastScale = 0;
  let i = start;
  let used = false;

  while (i < tokens.length) {
    const raw = tokens[i] ?? '';
    const glued = /^(\d[\d.,]*)(k|mil|lucas?|palos?)$/.exec(raw);
    const token = glued ? (glued[1] ?? raw) : raw;
    const digits = digitsValue(token);
    const word = UNITS[token];

    if (digits !== null || word !== undefined) {
      const value = digits ?? word ?? 0;
      current = (current ?? 0) + value;
      used = true;
      if (glued) {
        const scale = SCALES[glued[2] ?? ''] ?? 1;
        total += current * scale;
        lastScale = scale;
        current = null;
      }
      i += 1;
      continue;
    }
    const scale = SCALES[token];
    if (scale !== undefined) {
      // "mil" alone means 1.000; "un palo" already has its 1.
      total += (current ?? 1) * scale;
      lastScale = scale;
      current = null;
      used = true;
      i += 1;
      continue;
    }
    if (token === 'y' && used) {
      const next = tokens[i + 1] ?? '';
      if (HALF.has(next) && lastScale > 0 && current === null) {
        total += lastScale / 2;
        i += 2;
        continue;
      }
      if (UNITS[next] !== undefined) {
        i += 1;
        continue;
      }
      break;
    }
    if (HALF.has(token) && !used) {
      // "media luca" = 500, "medio palo" = 500.000
      const scaleAfter = SCALES[tokens[i + 1] ?? ''];
      if (scaleAfter !== undefined) {
        total += scaleAfter / 2;
        lastScale = scaleAfter;
        used = true;
        i += 2;
        continue;
      }
    }
    break;
  }

  if (!used) return null;
  const amount = Math.round(total + (current ?? 0));
  return amount > 0 ? { amount, start, end: i } : null;
}

const INCOME_WORDS = [
  'me pagaron', 'me pago', 'me consignaron', 'me consigno', 'me transfirieron', 'me entraron',
  'me entro', 'me dieron', 'me regalaron', 'recibi', 'gane', 'cobre', 'vendi', 'ingreso', 'ingresaron',
];
const EXPENSE_WORDS = ['gaste', 'pague', 'compre', 'me costo', 'me cobraron', 'di ', 'invite', 'tanquee'];

/** Words that say nothing about what the money was for. */
const FILLER = new Set([
  'gaste', 'pague', 'compre', 'me', 'costo', 'cobraron', 'pagaron', 'pago', 'consignaron', 'consigno',
  'transfirieron', 'entraron', 'entro', 'dieron', 'regalaron', 'recibi', 'gane', 'cobre', 'vendi',
  'ingreso', 'ingresaron', 'di', 'invite', 'tanquee', 'hoy', 'ayer', 'pesos', 'peso', 'plata',
  'en', 'de', 'del', 'para', 'por', 'un', 'una', 'el', 'la', 'los', 'las', 'unos', 'unas', 'y',
  'que', 'lo', 'le', 'al', 'a', 'con', 'mi', 'mis', 'yo', 'acabo', 'acabe', 'registra', 'anota',
  // The way people call it: "Numis, gasté 20 mil…" (HU-80).
  'numis', 'oye', 'ok', 'hey',
]);

/** Common words → default category names (setup.ts › SUGGESTED_CATEGORIES). Accent-free. */
const CATEGORY_HINTS: Record<string, readonly string[]> = {
  comida: ['empanada', 'almuerzo', 'desayuno', 'comida', 'cena', 'corrientazo', 'arepa', 'pizza', 'hamburguesa', 'restaurante', 'pollo', 'perro', 'sushi', 'domicilio', 'buñuelo', 'bunuelo'],
  transporte: ['bus', 'buseta', 'taxi', 'uber', 'didi', 'transmilenio', 'metro', 'mio', 'pasaje', 'gasolina', 'tanqueada', 'tanquee', 'parqueadero', 'peaje', 'moto', 'sitp', 'colectivo'],
  mercado: ['mercado', 'supermercado', 'tienda', 'd1', 'ara', 'exito', 'olimpica', 'carulla', 'jumbo', 'fruver', 'verduras', 'leche', 'huevos', 'pan'],
  antojos: ['chicle', 'dulce', 'dulces', 'helado', 'cafe', 'tinto', 'gaseosa', 'cerveza', 'pola', 'snack', 'papas', 'galletas', 'chocolatina', 'antojo', 'mecato', 'postre'],
  hogar: ['arriendo', 'hogar', 'casa', 'aseo', 'muebles', 'ferreteria'],
  servicios: ['luz', 'agua', 'gas', 'servicios', 'energia', 'recibo'],
  salud: ['drogueria', 'medicamento', 'medicamentos', 'pastillas', 'medico', 'cita', 'eps', 'farmacia', 'odontologo'],
  entretenimiento: ['cine', 'netflix', 'spotify', 'juego', 'concierto', 'fiesta', 'rumba', 'boleta', 'boletas', 'partido'],
  ropa: ['ropa', 'camisa', 'camiseta', 'zapatos', 'tenis', 'pantalon', 'jean', 'chaqueta', 'medias'],
  educacion: ['libro', 'libros', 'curso', 'matricula', 'universidad', 'colegio', 'fotocopias', 'cuaderno', 'semestre'],
  celular: ['celular', 'recarga', 'plan', 'internet', 'datos', 'minutos'],
  salario: ['salario', 'sueldo', 'quincena', 'nomina', 'prima'],
  ventas: ['venta', 'ventas', 'vendi'],
  'trabajos extra': ['trabajo', 'trabajito', 'freelance', 'turno', 'extra', 'proyecto', 'clase', 'clases'],
  regalos: ['regalo', 'regalaron', 'regalo', 'cumpleanos', 'aguinaldo'],
};

const stem = (word: string) => word.replace(/(es|s)$/, '');

/**
 * Other names people give these categories ("Alimentación", "Restaurantes", "Movilidad"…). A
 * category belongs to a group if any word of its name is the group's name, an alias or a hint,
 * so "almuerzo" also finds a category the user renamed (bug of the 17 Dec test).
 */
const CATEGORY_ALIASES: Record<string, readonly string[]> = {
  comida: ['alimentacion', 'alimento', 'alimentos', 'comidas', 'restaurante', 'restaurantes', 'almuerzos', 'comer', 'almorce', 'almorzar', 'desayune', 'cene', 'comi', 'onces', 'comidita'],
  transporte: ['movilidad', 'pasajes', 'carro', 'vehiculo', 'gasolina', 'tanquee'],
  mercado: ['supermercado', 'viveres', 'despensa', 'compras', 'merque', 'mercar'],
  antojos: ['mecato', 'gustos', 'caprichos', 'golosinas', 'onces'],
  hogar: ['vivienda', 'casa', 'arriendo'],
  servicios: ['facturas', 'cuentas', 'recibos', 'publicos'],
  salud: ['medicina', 'farmacia', 'drogueria'],
  entretenimiento: ['ocio', 'diversion', 'salidas', 'planes', 'diversiones'],
  ropa: ['vestuario', 'moda', 'calzado'],
  educacion: ['estudio', 'estudios', 'universidad', 'colegio'],
  celular: ['telefono', 'internet', 'plan'],
  salario: ['sueldo', 'nomina', 'pago'],
  ventas: ['negocio', 'vendi'],
  'trabajos extra': ['freelance', 'extras', 'trabajos'],
  regalos: ['regalo', 'aguinaldo'],
};

const GROUPS = Object.entries(CATEGORY_HINTS).map(([name, hints]) => {
  const words = [...name.split(' '), ...(CATEGORY_ALIASES[name] ?? []), ...hints].map(stem);
  return { name, words: new Set(words) };
});

/** Words a category of this name answers to: its group's words, or none. */
function categoryWords(categoryName: string): ReadonlySet<string> {
  const key = normalizeSpoken(categoryName);
  const parts = key.split(' ').filter((p) => p.length > 2).map(stem);
  const group =
    GROUPS.find((g) => key === g.name || key.startsWith(`${g.name} `)) ??
    GROUPS.find((g) => parts.some((p) => g.words.has(p)));
  return group?.words ?? new Set();
}

/** Picks a category of `type`: by its own name first, then by the hints of its group. */
function guessCategory(words: readonly string[], type: SpokenType, categories: readonly SpokenCategory[]): string | null {
  const candidates = categories.filter((c) => c.kind === type);
  const stems = new Set(words.map(stem));
  const byName = candidates.find((c) =>
    normalizeSpoken(c.name)
      .split(' ')
      .some((part) => part.length > 2 && stems.has(stem(part))),
  );
  if (byName) return byName.id;
  for (const category of candidates) {
    const known = categoryWords(category.name);
    if ([...stems].some((s) => known.has(s))) return category.id;
  }
  return null;
}

/** "gasté 5 mil en empanadas" → { amount: 5000, type: 'expense', categoryId, note: 'Empanadas' }. */
export function parseSpokenMovement(text: string, categories: readonly SpokenCategory[] = []): SpokenMovement {
  // Same tokens twice: normalized to understand, original to keep the accents in the note.
  const original = text
    // "20 000": the recognizer may group thousands with spaces.
    .replace(/(\d) (?=\d{3}(?!\d))/g, '$1')
    .replace(/[¿?¡!"“”$]/g, ' ')
    .split(/\s+/)
    .map((t) => t.replace(/[.,;:]+$/, ''))
    .filter(Boolean);
  const tokens = original.map(normalizeSpoken);
  const padded = ` ${tokens.join(' ')} `;
  const isIncome = INCOME_WORDS.some((w) => padded.includes(` ${w} `));
  const isExpense = EXPENSE_WORDS.some((w) => padded.includes(` ${w.trim()} `));
  let type: SpokenType = isIncome && !isExpense ? 'income' : 'expense';

  let match: AmountMatch | null = null;
  for (let i = 0; i < tokens.length && !match; i += 1) {
    const candidate = readAmount(tokens, i);
    // A lone "un"/"una" is an article ("una empanada"), not an amount.
    if (candidate && !(candidate.end - candidate.start === 1 && UNITS[tokens[i] ?? ''] === 1 && !/\d/.test(tokens[i] ?? ''))) {
      match = candidate;
    }
  }

  const kept = tokens.flatMap((w, i) =>
    (match && i >= match.start && i < match.end) || FILLER.has(w) || /^\d/.test(w) ? [] : [i],
  );
  const words = kept.map((i) => tokens[i] ?? '');
  const shown = kept.map((i) => (original[i] ?? '').toLowerCase());
  const categoryId = guessCategory(words, type, categories);
  if (!isIncome && !isExpense && categoryId === null) {
    // "una quincena" or "el sueldo" with no verb: income if an income category matches.
    const incomeId = guessCategory(words, 'income', categories);
    if (incomeId !== null) {
      type = 'income';
      return { amount: match?.amount ?? null, type, categoryId: incomeId, note: noteOf(shown) };
    }
  }
  return { amount: match?.amount ?? null, type, categoryId, note: noteOf(shown) };
}

function noteOf(words: readonly string[]): string | null {
  if (words.length === 0) return null;
  const note = words.join(' ').slice(0, 80);
  return note.charAt(0).toUpperCase() + note.slice(1);
}

/**
 * The category a free text talks about ("¿cuánto gasté en almuerzos?" → Comida), with the same
 * rules as the voice parser: its own name first, then the words of its group. Used by the
 * assistant (HU-90).
 */
export function findCategory(text: string, type: SpokenType, categories: readonly SpokenCategory[]): string | null {
  const words = normalizeSpoken(text)
    .replace(/[.,;:]/g, ' ')
    .split(' ')
    .filter((w) => w && !FILLER.has(w));
  return guessCategory(words, type, categories);
}
