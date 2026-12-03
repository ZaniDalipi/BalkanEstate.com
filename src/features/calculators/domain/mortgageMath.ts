/**
 * Mortgage maths: the monthly repayment of an amortising loan and what the loan
 * costs in total. Pure functions, no React.
 */

/** Monthly repayment of an amortising loan; 0 when there is nothing to repay. */
export function monthlyRepayment(principal: number, annualRatePercent: number, termYears: number): number {
  if (principal <= 0 || annualRatePercent <= 0 || termYears <= 0) return 0;
  const monthlyRate = (annualRatePercent / 100) / 12;
  const payments = termYears * 12;
  const growth = Math.pow(1 + monthlyRate, payments);
  const payment = principal * (monthlyRate * growth) / (growth - 1);
  return payment > 0 ? payment : 0;
}

export interface LoanBreakdown {
  loanAmount: number;
  totalPayment: number;
  totalInterest: number;
  /** Share of everything repaid that is principal (0–1). */
  principalPct: number;
}

/** Loan, total repaid, total interest and the principal share, for a deposit. */
export function loanBreakdown(price: number, deposit: number, monthlyPayment: number, termYears: number): LoanBreakdown {
  const loanAmount = Math.max(0, price - deposit);
  const totalPayment = monthlyPayment * termYears * 12;
  const totalInterest = Math.max(0, totalPayment - loanAmount);
  const principalPct = totalPayment > 0 ? loanAmount / totalPayment : 0;
  return { loanAmount, totalPayment, totalInterest, principalPct };
}

/**
 * Step for the €-amount slider: ~200 stops across the track (fine enough that a
 * drag reads as continuous) rounded to a 1/2/5 figure so the number under the
 * finger still looks deliberate.
 */
export function amountStepFor(price: number): number {
  if (!(price > 0)) return 1;
  const raw = price / 200;
  const magnitude = Math.pow(10, Math.floor(Math.log10(raw)));
  const normalized = raw / magnitude;
  const nice = normalized >= 5 ? 5 : normalized >= 2 ? 2 : 1;
  return Math.max(1, nice * magnitude);
}

/** Interest-rate bounds the rate field accepts. */
export const MIN_RATE = 0.01;
export const MAX_RATE = 30;

/**
 * Deposit health bands, as a share of the property price. Lenders across the
 * region price 20% as the "normal" deposit and treat anything under 10% as a
 * high-risk loan, so those are the two boundaries the slider colours on.
 */
export const DEPOSIT_FAIR_FROM = 10;
export const DEPOSIT_STRONG_FROM = 20;

export type DepositBand = 'strong' | 'fair' | 'low';

export const depositBand = (sharePercent: number): DepositBand =>
  sharePercent >= DEPOSIT_STRONG_FROM ? 'strong' : sharePercent >= DEPOSIT_FAIR_FROM ? 'fair' : 'low';

/**
 * Clean what was typed in the rate field: comma decimals become dots and a stuck
 * leading zero is dropped ("04" → "4"). Returns null for anything not numeric,
 * which the field ignores.
 */
export function normaliseRateInput(typed: string): string | null {
  let value = typed.replace(',', '.');
  if (!/^\d*\.?\d*$/.test(value)) return null;
  if (/^0\d/.test(value)) value = value.replace(/^0+/, '');
  return value;
}

/** Why a typed rate can't be used, or null when it can. */
export function rateInputProblem(value: string): 'required' | 'range' | null {
  const num = parseFloat(value);
  if (value === '' || Number.isNaN(num)) return 'required';
  if (num < MIN_RATE || num > MAX_RATE) return 'range';
  return null;
}
