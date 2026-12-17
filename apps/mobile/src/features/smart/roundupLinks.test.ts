import { describe, expect, it } from 'vitest';
import { roundupLinks } from './roundupLinks';

describe('roundupLinks', () => {
  it('"Deshacer" encuentra el redondeo enviado con "Sí, mándalo" y lo olvida', () => {
    roundupLinks.link('gasto-1', 'redondeo-1');
    expect(roundupLinks.take('gasto-1')).toBe('redondeo-1');
    expect(roundupLinks.take('gasto-1')).toBeUndefined();
  });

  it('un gasto sin redondeo no devuelve nada', () => {
    expect(roundupLinks.take('gasto-sin-redondeo')).toBeUndefined();
  });
});
