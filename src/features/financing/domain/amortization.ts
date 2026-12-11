import { annuityPayment, monthlyRateOf } from './loanMath';
import { rateAt, rateChangesAt, type RateSegment } from './rateStructure';

export type ExtraStrategy = 'reduceTerm' | 'reducePayment';

export interface ExtraPayments {
  /** Added to every payment from `monthlyFromMonth` on. */
  monthly: number;
  monthlyFromMonth: number;
  /** Paid once a year, with every 12th payment. */
  annual: number;
  /** A single lump sum with payment `month`. */
  oneTime: { month: number; amount: number } | null;
  /** Fee the bank charges on early repaid principal, in percent of it. */
  feePct: number;
  strategy: ExtraStrategy;
}

export const NO_EXTRAS: ExtraPayments = {
  monthly: 0, monthlyFromMonth: 1, annual: 0, oneTime: null, feePct: 0, strategy: 'reduceTerm',
};

export interface ScheduleInput {
  principal: number;
  months: number;
  segments: RateSegment[];
  extras?: ExtraPayments;
  /** Recurring loan-related charges (account fee, insurance) per month. */
  monthlyFees?: number;
}

export interface ScheduleRow {
  n: number;
  annualRatePct: number;
  openingBalance: number;
  interest: number;
  scheduledPrincipal: number;
  extraPrincipal: number;
  /** Recurring fees plus any early-repayment fee charged with this payment. */
  fees: number;
  earlyRepaymentFee: number;
  /** Regular instalment: interest + scheduled principal. */
  payment: number;
  /** Everything paid this month: instalment + extra principal + fees. */
  totalPayment: number;
  closingBalance: number;
}

export interface ScheduleTotals {
  payments: number;
  interest: number;
  scheduledPrincipal: number;
  extraPrincipal: number;
  fees: number;
  earlyRepaymentFees: number;
  totalPaid: number;
}

export interface Schedule {
  rows: ScheduleRow[];
  totals: ScheduleTotals;
}

const EPSILON = 1e-7;

function extraFor(extras: ExtraPayments, n: number): number {
  let extra = 0;
  if (extras.monthly > 0 && n >= extras.monthlyFromMonth) extra += extras.monthly;
  if (extras.annual > 0 && n % 12 === 0) extra += extras.annual;
  if (extras.oneTime && extras.oneTime.month === n) extra += Math.max(0, extras.oneTime.amount);
  return extra;
}

/**
 * Month-by-month schedule. When the rate changes the instalment is recomputed
 * from the *outstanding* balance over the *remaining* months. Extra payments
 * never exceed the balance; once it reaches zero the schedule stops.
 */
export function buildSchedule(input: ScheduleInput): Schedule {
  const extras = input.extras ?? NO_EXTRAS;
  const fees = Math.max(0, input.monthlyFees ?? 0);
  const rows: ScheduleRow[] = [];
  let balance = Math.max(0, input.principal);
  let payment = annuityPayment(balance, rateAt(input.segments, 1), input.months);

  for (let n = 1; n <= input.months && balance > EPSILON; n += 1) {
    const rate = rateAt(input.segments, n);
    if (rateChangesAt(input.segments, n)) payment = annuityPayment(balance, rate, input.months - n + 1);
    const interest = balance * monthlyRateOf(rate);
    const due = n === input.months ? balance : Math.max(0, payment - interest);
    const scheduledPrincipal = Math.min(due, balance);
    const afterScheduled = balance - scheduledPrincipal;
    const extraPrincipal = Math.min(extraFor(extras, n), afterScheduled);
    const earlyRepaymentFee = (extraPrincipal * Math.max(0, extras.feePct)) / 100;
    let closingBalance = afterScheduled - extraPrincipal;
    if (closingBalance < EPSILON) closingBalance = 0;
    const regular = interest + scheduledPrincipal;
    rows.push({
      n, annualRatePct: rate, openingBalance: balance, interest, scheduledPrincipal, extraPrincipal,
      fees: fees + earlyRepaymentFee, earlyRepaymentFee, payment: regular,
      totalPayment: regular + extraPrincipal + fees + earlyRepaymentFee, closingBalance,
    });
    if (extraPrincipal > 0 && extras.strategy === 'reducePayment' && closingBalance > 0) {
      payment = annuityPayment(closingBalance, rate, input.months - n);
    }
    balance = closingBalance;
  }
  return { rows, totals: sumRows(rows) };
}

export function sumRows(rows: ScheduleRow[]): ScheduleTotals {
  const t: ScheduleTotals = {
    payments: rows.length, interest: 0, scheduledPrincipal: 0, extraPrincipal: 0,
    fees: 0, earlyRepaymentFees: 0, totalPaid: 0,
  };
  for (const r of rows) {
    t.interest += r.interest;
    t.scheduledPrincipal += r.scheduledPrincipal;
    t.extraPrincipal += r.extraPrincipal;
    t.fees += r.fees;
    t.earlyRepaymentFees += r.earlyRepaymentFee;
    t.totalPaid += r.totalPayment;
  }
  return t;
}
