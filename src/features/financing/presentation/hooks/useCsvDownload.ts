import { useCallback } from 'react';
import type { TFunction } from 'i18next';
import { CSV_COLUMNS, scheduleCsv, type CsvColumn } from '../../domain/scheduleCsv';
import type { ScheduleRow } from '../../domain/amortization';

const HEADERS: Record<CsvColumn, string> = {
  n: 'Payment number', date: 'Payment date', openingBalance: 'Opening balance (EUR)', interest: 'Interest (EUR)',
  scheduledPrincipal: 'Scheduled principal (EUR)', extraPrincipal: 'Extra principal (EUR)', fees: 'Fees (EUR)',
  totalPayment: 'Total payment (EUR)', closingBalance: 'Closing balance (EUR)', annualRatePct: 'Annual interest rate (%)',
};

/** Saves the schedule as a CSV file with translated headers. */
export function useCsvDownload(rows: ScheduleRow[], start: { year: number; month: number } | null) {
  return useCallback((t: TFunction) => {
    const headers = Object.fromEntries(CSV_COLUMNS.map((c) => [c, t(`financing.csv.${c}`, { defaultValue: HEADERS[c] })])) as Record<CsvColumn, string>;
    const blob = new Blob([`\uFEFF${scheduleCsv(rows, headers, start)}`], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'repayment-schedule-eur.csv';
    a.click();
    URL.revokeObjectURL(url);
  }, [rows, start]);
}
