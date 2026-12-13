import { buildSchedule, NO_EXTRAS, type ExtraPayments, type Schedule } from './amortization';
import type { RateSegment } from './rateStructure';

export interface EarlyRepaymentOutcome {
  strategy: ExtraPayments['strategy'];
  schedule: Schedule;
  months: number;
  monthsSaved: number;
  totalInterest: number;
  interestSaved: number;
  extraPaid: number;
  fees: number;
  /** Interest saved minus early-repayment fees entered. */
  netSavings: number;
  /** Regular instalment right after the first extra payment. */
  paymentAfterFirstExtra: number;
}

export interface EarlyRepaymentComparison {
  baseline: Schedule;
  reduceTerm: EarlyRepaymentOutcome;
  reducePayment: EarlyRepaymentOutcome;
}

function outcome(baseline: Schedule, schedule: Schedule, strategy: ExtraPayments['strategy']): EarlyRepaymentOutcome {
  const firstExtra = schedule.rows.findIndex((r) => r.extraPrincipal > 0);
  const after = firstExtra >= 0 ? schedule.rows[firstExtra + 1] : undefined;
  const interestSaved = baseline.totals.interest - schedule.totals.interest;
  return {
    strategy,
    schedule,
    months: schedule.rows.length,
    monthsSaved: baseline.rows.length - schedule.rows.length,
    totalInterest: schedule.totals.interest,
    interestSaved,
    extraPaid: schedule.totals.extraPrincipal,
    fees: schedule.totals.earlyRepaymentFees,
    netSavings: interestSaved - schedule.totals.earlyRepaymentFees,
    paymentAfterFirstExtra: after?.payment ?? 0,
  };
}

/** Same extra payments under both strategies, against the loan without them. */
export function compareEarlyRepayment(
  principal: number,
  months: number,
  segments: RateSegment[],
  extras: Omit<ExtraPayments, 'strategy'>,
): EarlyRepaymentComparison {
  const baseline = buildSchedule({ principal, months, segments, extras: NO_EXTRAS });
  const run = (strategy: ExtraPayments['strategy']) =>
    buildSchedule({ principal, months, segments, extras: { ...extras, strategy } });
  return {
    baseline,
    reduceTerm: outcome(baseline, run('reduceTerm'), 'reduceTerm'),
    reducePayment: outcome(baseline, run('reducePayment'), 'reducePayment'),
  };
}
