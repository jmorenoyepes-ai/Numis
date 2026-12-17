import { describe, expect, it } from 'vitest';
import { csvCell, csvFileName, movementsToCsv, type CsvMovement } from './csv';

const at = (y: number, mo: number, d: number, h: number, mi: number) => new Date(y, mo - 1, d, h, mi).toISOString();

const bus: CsvMovement = { type: 'expense', amount: 3_200, occurred_at: at(2026, 12, 15, 7, 5), category: 'Transporte', pocket: 'Efectivo' };
const sueldo: CsvMovement = { type: 'income', amount: 2_500_000, occurred_at: at(2026, 12, 1, 9, 0), category: 'Salario', pocket: 'Bancolombia' };

describe('movementsToCsv (RF-AUTH-10)', () => {
  it('starts with a BOM and the header, separated with ; and CRLF', () => {
    const csv = movementsToCsv([]);
    expect(csv.startsWith('﻿')).toBe(true);
    expect(csv).toBe('﻿Fecha;Hora;Tipo;Monto;Categoría;Bolsillo;Bolsillo destino;Meta;Nota\r\n');
  });

  it('writes one row per movement, oldest first, with whole pesos and local time', () => {
    const lines = movementsToCsv([bus, sueldo]).slice(1).trimEnd().split('\r\n');
    expect(lines).toHaveLength(3);
    expect(lines[1]).toBe('2026-12-01;09:00;Ingreso;2500000;Salario;Bancolombia;;;');
    expect(lines[2]).toBe('2026-12-15;07:05;Gasto;3200;Transporte;Efectivo;;;');
  });

  it('names transfers and goal movements', () => {
    const lines = movementsToCsv([
      { type: 'transfer', amount: 50_000, occurred_at: at(2026, 12, 2, 10, 0), pocket: 'Bancolombia', to_pocket: 'Nequi' },
      { type: 'goal_deposit', amount: 800, occurred_at: at(2026, 12, 3, 10, 0), pocket: 'Nequi', goal: 'Viaje' },
      { type: 'goal_withdrawal', amount: 100, occurred_at: at(2026, 12, 4, 10, 0), pocket: 'Nequi', goal: 'Viaje' },
    ]).trimEnd().split('\r\n');
    expect(lines[1]).toBe('2026-12-02;10:00;Traslado;50000;;Bancolombia;Nequi;;');
    expect(lines[2]).toContain(';Aporte a meta;800;;Nequi;;Viaje;');
    expect(lines[3]).toContain(';Retiro de meta;100;');
  });

  it('quotes notes with separators, quotes or line breaks', () => {
    const csv = movementsToCsv([{ ...bus, note: 'Bus; ida "y" vuelta\nal centro' }]);
    expect(csv).toContain(';"Bus; ida ""y"" vuelta\nal centro"\r\n');
  });

  it('never lets a note run as a spreadsheet formula', () => {
    expect(csvCell('=HYPERLINK("x")')).toBe('"\'=HYPERLINK(""x"")"');
    expect(csvCell('+57 300')).toBe("'+57 300");
    expect(csvCell('-sin azúcar')).toBe("'-sin azúcar");
    expect(csvCell(3200)).toBe('3200');
    expect(csvCell(null)).toBe('');
  });

  it('names the file with the date', () => {
    expect(csvFileName(new Date(2026, 11, 17))).toBe('numis-movimientos-2026-12-17.csv');
  });
});
