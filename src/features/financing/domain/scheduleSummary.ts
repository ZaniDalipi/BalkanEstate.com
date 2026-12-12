import type { ScheduleRow } from './amortization';

export interface YearSummary {
  year: number;
  interest: number;
  principal: number;
  fees: number;
  totalPaid: number;
  closingBalance: number;
  cumulativeInterest: number;
}

/** Twelve payments per row, the default view of the schedule. */
export function summarizeByYear(rows: ScheduleRow[]): YearSummary[] {
  const years: YearSummary[] = [];
  let cumulative = 0;
  for (const r of rows) {
    const index = Math.ceil(r.n / 12) - 1;
    if (!years[index]) {
      years[index] = { year: index + 1, interest: 0, principal: 0, fees: 0, totalPaid: 0, closingBalance: 0, cumulativeInterest: 0 };
    }
    const y = years[index];
    y.interest += r.interest;
    y.principal += r.scheduledPrincipal + r.extraPrincipal;
    y.fees += r.fees;
    y.totalPaid += r.totalPayment;
    y.closingBalance = r.closingBalance;
    cumulative += r.interest;
    y.cumulativeInterest = cumulative;
  }
  return years;
}

/** Calendar month of payment `n` when the first payment falls in `start` (month 1–12). */
export function paymentDate(start: { year: number; month: number }, n: number): { year: number; month: number } {
  const zeroBased = start.month - 1 + (n - 1);
  return { year: start.year + Math.floor(zeroBased / 12), month: (zeroBased % 12) + 1 };
}
