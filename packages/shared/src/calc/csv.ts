import { toCalendarDate } from '../dates';
import type { TransactionType } from '../schemas/entities';

/**
 * Movements → CSV (RF-AUTH-10, HU-60). Pure, so the phone builds it offline and the web
 * (RF-WEB-04) reuses it. Made for Excel in Spanish and Google Sheets:
 * - `;` as separator (Excel with Colombian settings uses `,` for decimals),
 * - UTF-8 with BOM so accents show right, CRLF line ends,
 * - amounts as plain whole pesos, without "$" or dots, so they can be summed,
 * - text that starts with = + - @ gets a leading ' so a spreadsheet never runs it as a formula.
 */

export interface CsvMovement {
  type: TransactionType;
  amount: number;
  /** ISO date-time; shown in the device's local time. */
  occurred_at: string;
  category?: string | null;
  pocket: string;
  to_pocket?: string | null;
  goal?: string | null;
  note?: string | null;
}

export const CSV_HEADER = ['Fecha', 'Hora', 'Tipo', 'Monto', 'Categoría', 'Bolsillo', 'Bolsillo destino', 'Meta', 'Nota'] as const;

const TYPE_LABEL: Record<TransactionType, string> = {
  expense: 'Gasto',
  income: 'Ingreso',
  transfer: 'Traslado',
  goal_deposit: 'Aporte a meta',
  goal_withdrawal: 'Retiro de meta',
};

const SEPARATOR = ';';
const BOM = '﻿';

/** Quotes a cell when needed and defuses formulas. */
export function csvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  let text = String(value);
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[";\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function localTime(date: Date): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

/** Builds the file, oldest first. */
export function movementsToCsv(movements: readonly CsvMovement[]): string {
  const rows = [...movements]
    .sort((a, b) => a.occurred_at.localeCompare(b.occurred_at))
    .map((m) => {
      const at = new Date(m.occurred_at);
      return [
        toCalendarDate(at),
        localTime(at),
        TYPE_LABEL[m.type],
        m.amount,
        m.category,
        m.pocket,
        m.to_pocket,
        m.goal,
        m.note,
      ]
        .map(csvCell)
        .join(SEPARATOR);
    });
  return BOM + [CSV_HEADER.join(SEPARATOR), ...rows].join('\r\n') + '\r\n';
}

/** "numis-movimientos-2026-12-17.csv" */
export function csvFileName(today: Date): string {
  return `numis-movimientos-${toCalendarDate(today)}.csv`;
}
