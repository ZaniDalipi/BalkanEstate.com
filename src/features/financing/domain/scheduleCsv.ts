import type { ScheduleRow } from './amortization';
import { paymentDate } from './scheduleSummary';

export const CSV_COLUMNS = [
  'n', 'date', 'openingBalance', 'interest', 'scheduledPrincipal', 'extraPrincipal',
  'fees', 'totalPayment', 'closingBalance', 'annualRatePct',
] as const;

export type CsvColumn = (typeof CSV_COLUMNS)[number];

const quote = (v: string): string => (/[",\n;]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
const eur = (v: number): string => (Math.round(v * 100) / 100 || 0).toFixed(2);

/**
 * Machine-readable CSV: comma separated, "." decimals, amounts in EUR with two
 * decimals, dates as YYYY-MM. Headers come translated from the caller.
 */
export function scheduleCsv(
  rows: ScheduleRow[],
  headers: Record<CsvColumn, string>,
  start: { year: number; month: number } | null,
): string {
  const lines = [CSV_COLUMNS.map((c) => quote(headers[c])).join(',')];
  for (const r of rows) {
    const d = start ? paymentDate(start, r.n) : null;
    lines.push([
      String(r.n),
      d ? `${d.year}-${String(d.month).padStart(2, '0')}` : '',
      eur(r.openingBalance), eur(r.interest), eur(r.scheduledPrincipal), eur(r.extraPrincipal),
      eur(r.fees), eur(r.totalPayment), eur(r.closingBalance), String(Math.round(r.annualRatePct * 10000) / 10000),
    ].join(','));
  }
  return `${lines.join('\n')}\n`;
}
