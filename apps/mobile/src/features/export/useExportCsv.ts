import { csvFileName, movementsToCsv } from '@numis/shared';
import { useCallback } from 'react';
import { useLocalQuery, useRepoContext } from '@/features/data/useLocalData';
import { shareTextFile } from '@/lib/shareFile';
import { transactionsRepo } from '@/repos/transactions';

/** ISO instants: `from` inclusive, `to` exclusive (same as the movements list). */
export interface ExportRange {
  from?: string;
  to?: string;
}

export type ExportResult = { ok: true; count: number; message: string } | { ok: false; message: string };

/**
 * HU-60 · Exportar CSV (RF-AUTH-10). Works without internet: reads SQLite, builds the file with
 * `movementsToCsv` and opens the share sheet.
 * - `count`: movements in the range (all of them, not a page), `undefined` while loading.
 * - `exportCsv()`: never throws; show `message`.
 */
export function useExportCsv(range: ExportRange) {
  const ctx = useRepoContext();
  const key = `${range.from ?? ''}|${range.to ?? ''}`;
  const count = useLocalQuery((c) => transactionsRepo.forExport(c, range).length, [key]);

  const exportCsv = useCallback(async (): Promise<ExportResult> => {
    if (!ctx) return { ok: false, message: 'Todavía estamos cargando tus datos. Intenta de nuevo.' };
    const rows = transactionsRepo.forExport(ctx, range);
    if (rows.length === 0) return { ok: false, message: 'No hay movimientos en ese rango.' };
    try {
      const how = await shareTextFile(csvFileName(new Date()), movementsToCsv(rows), 'text/csv');
      const what = rows.length === 1 ? '1 movimiento' : `${rows.length} movimientos`;
      return {
        ok: true,
        count: rows.length,
        message: how === 'file' ? `Listo: ${what} en tu archivo CSV.` : `Listo: ${what}. Se compartieron como texto.`,
      };
    } catch (error) {
      console.error('[export]', error);
      return { ok: false, message: 'No pudimos crear el archivo. Intenta de nuevo.' };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` stands for the range
  }, [ctx, key]);

  return { count, exportCsv };
}
