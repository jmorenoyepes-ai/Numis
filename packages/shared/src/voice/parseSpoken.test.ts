import { describe, expect, it } from 'vitest';
import { parseSpokenMovement, type SpokenCategory } from './parseSpoken';

const cat = (id: string, name: string, kind: SpokenCategory['kind'] = 'expense'): SpokenCategory => ({ id, name, kind });
const categories = [
  cat('comida', 'Comida'),
  cat('transporte', 'Transporte'),
  cat('mercado', 'Mercado'),
  cat('antojos', 'Antojos'),
  cat('educacion', 'Educación'),
  cat('celular', 'Celular e internet'),
  cat('salario', 'Salario', 'income'),
  cat('extra', 'Trabajos extra', 'income'),
];
const parse = (text: string) => parseSpokenMovement(text, categories);

describe('registro por voz: montos (HU-80)', () => {
  it.each([
    ['gasté 5 mil en empanadas', 5_000],
    ['gasté cinco mil en empanadas', 5_000],
    ['20 lucas de mercado', 20_000],
    ['una luca de chicle', 1_000],
    ['media luca de tinto', 500],
    ['un palo de arriendo', 1_000_000],
    ['me pagaron un palo y medio', 1_500_000],
    ['2 palos y medio de la moto', 2_500_000],
    ['medio palo en ropa', 500_000],
    ['$12.500 de almuerzo', 12_500],
    ['pagué 1.250.000 de la matrícula', 1_250_000],
    ['2,5 millones del semestre', 2_500_000],
    ['20k de taxi', 20_000],
    ['2.500 de bus', 2_500],
    ['treinta y cinco mil de pizza', 35_000],
    ['ciento veinte mil de mercado', 120_000],
    ['tres mil quinientos de pasaje', 3_500],
    ['un millón doscientos mil de sueldo', 1_200_000],
    ['dos mil doscientos de buñuelo', 2_200],
    ['mil pesos de chicle', 1_000],
  ])('"%s" → %i', (text, amount) => {
    expect(parse(text).amount).toBe(amount);
  });

  it('sin monto lo deja vacío para que la persona lo escriba', () => {
    expect(parse('compré una empanada').amount).toBeNull();
  });
});

describe('registro por voz: tipo, categoría y nota', () => {
  it('gasto con categoría por palabra conocida y la nota con tildes', () => {
    expect(parse('Gasté 5 mil en empanadas')).toEqual({ amount: 5_000, type: 'expense', categoryId: 'comida', note: 'Empanadas' });
    expect(parse('una luca de chicle')).toMatchObject({ categoryId: 'antojos', note: 'Chicle' });
    expect(parse('8 mil de fotocopias para la clase de cálculo')).toMatchObject({ categoryId: 'educacion', note: 'Fotocopias clase cálculo' });
  });

  it('ingresos por el verbo o por la categoría', () => {
    expect(parse('me pagaron 2 palos de la quincena')).toMatchObject({ amount: 2_000_000, type: 'income', categoryId: 'salario' });
    expect(parse('recibí 80 mil por un trabajito')).toMatchObject({ type: 'income', categoryId: 'extra' });
    expect(parse('la quincena, un millón')).toMatchObject({ type: 'income', categoryId: 'salario' });
  });

  it('por el nombre de la categoría del usuario', () => {
    expect(parse('15 mil de recarga del celular')).toMatchObject({ categoryId: 'celular' });
    expect(parseSpokenMovement('40 mil del gimnasio', [cat('gym', 'Gimnasio')])).toMatchObject({ categoryId: 'gym', note: 'Gimnasio' });
  });

  it('ignora el nombre de la app al principio', () => {
    expect(parse('Numis, gasté 20 mil en almuerzo')).toEqual({ amount: 20_000, type: 'expense', categoryId: 'comida', note: 'Almuerzo' });
  });

  it('sin pistas: gasto, sin categoría y sin nota', () => {
    expect(parse('gasté 3 mil')).toEqual({ amount: 3_000, type: 'expense', categoryId: null, note: null });
  });

  it('encuentra la categoría aunque el usuario la haya renombrado (prueba del 17 dic)', () => {
    const renamed = [cat("a", "Alimentación"), cat("m", "Movilidad"), cat("r", "Restaurantes"), cat("o", "Otros")];
    expect(parseSpokenMovement("gasté 20 mil en almuerzo", renamed).categoryId).toBe("a");
    expect(parseSpokenMovement("almorcé 15 mil", renamed).categoryId).toBe("a");
    expect(parseSpokenMovement("10 mil de taxi", renamed).categoryId).toBe("m");
    expect(parseSpokenMovement("40 mil de pizza", [cat("r", "Restaurantes")]).categoryId).toBe("r");
    expect(parseSpokenMovement("gasté 3 mil en chicle", [cat("o", "Otros")]).categoryId).toBeNull();
  });

  it('lee los miles separados con espacio o coma, como los escribe el reconocedor', () => {
    expect(parse("Gasté 20 000 en almuerzo").amount).toBe(20_000);
    expect(parse("gasté $20,000 en almuerzo").amount).toBe(20_000);
    expect(parse("me pagaron 1 250 000").amount).toBe(1_250_000);
  });
});
