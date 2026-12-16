import { shiftPeriod, type Period } from '@numis/shared';
import { useLocalQuery } from '@/features/data/useLocalData';
import { reportFor } from './service';

/*
 * Report screen (HU-30, HU-31). `date` is any moment of the period to show: to go back a
 * period (swipe right) use `previousPeriod`, to come back `nextPeriod`. Reads only SQLite.
 */
export function useReport(period: Period, date: Date, pocketId?: string) {
  return useLocalQuery((ctx) => reportFor(ctx, { period, date, pocketId }, new Date()), [period, date.getTime(), pocketId]);
}

export const previousPeriod = (period: Period, date: Date) => shiftPeriod(period, date, -1);
export const nextPeriod = (period: Period, date: Date) => shiftPeriod(period, date, 1);
