import { toCalendarDate, type Transaction } from '@numis/shared';

/*
 * Cálculos del panel web que no dependen de React, para probarlos con Vitest
 * (docs/14 › break-ui: nombres largos, montos enormes, listas vacías).
 */

const WEEKDAYS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

export interface MovementGroup {
  /** Día local "YYYY-MM-DD". */
  day: string;
  /** "Hoy", "Ayer" o "mié 16 dic" (con año si no es el de `now`). */
  label: string;
  /** Ingresos − gastos del día; transferencias y metas no cuentan. */
  net: number;
  items: Transaction[];
}

/** "Hoy", "Ayer" o "mié 16 dic". Usa el día local, no el UTC: de noche en Colombia ya es otro día en UTC. */
export function dayLabel(day: string, now: Date): string {
  const today = toCalendarDate(now);
  const yesterday = toCalendarDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
  if (day === today) return 'Hoy';
  if (day === yesterday) return 'Ayer';
  const [y, m, d] = day.split('-').map(Number);
  const date = new Date(y ?? 0, (m ?? 1) - 1, d ?? 1);
  const base = `${WEEKDAYS[date.getDay()]} ${date.getDate()} ${MONTHS[date.getMonth()]}`;
  return date.getFullYear() === now.getFullYear() ? base : `${base} ${date.getFullYear()}`;
}

/** Movimientos agrupados por día local, en el orden en que llegan (más nuevos primero). */
export function groupMovementsByDay(
  transactions: readonly Transaction[],
  now: Date,
): MovementGroup[] {
  const groups = new Map<string, MovementGroup>();
  for (const tx of transactions) {
    const day = toCalendarDate(new Date(tx.occurred_at));
    let group = groups.get(day);
    if (!group) {
      group = { day, label: dayLabel(day, now), net: 0, items: [] };
      groups.set(day, group);
    }
    group.items.push(tx);
    if (tx.type === 'income') group.net += tx.amount;
    else if (tx.type === 'expense') group.net -= tx.amount;
  }
  return [...groups.values()];
}

/** Cuántos movimientos se dibujan de entrada; el resto con "Ver más" (miles de filas traban el navegador). */
export const MOVEMENTS_PAGE = 100;

/**
 * Monto escrito a mano en el panel: solo dígitos, entero positivo y sin pasar `max`.
 * null si no sirve (vacío, 0 o demasiado grande).
 */
export function parseAmountInput(raw: string, max: number): number | null {
  const digits = raw.replaceAll(/\D/g, '');
  if (!digits || digits.length > String(max).length) return null;
  const value = Number(digits);
  return value > 0 && value <= max ? value : null;
}
