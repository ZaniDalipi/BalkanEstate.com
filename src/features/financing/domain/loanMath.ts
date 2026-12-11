/**
 * Core annuity maths for a fully amortising loan with equal monthly payments.
 * Pure functions: no React, no formatting, no rounding of intermediate values.
 *
 *   M = P × r / (1 − (1 + r)^(−n))
 *
 * (1 + r)^n is computed as exp(n · log1p(r)) and 1 − (1 + r)^(−n) as
 * −expm1(−n · log1p(r)), which stays accurate for very small positive rates.
 */

/** Nominal annual rate in percent → monthly rate as a fraction. */
export function monthlyRateOf(annualRatePct: number): number {
  return annualRatePct / 100 / 12;
}

/** Replace NaN/±Infinity with 0 and −0 with 0, so no result can read as "−0 €". */
export function finite(value: number): number {
  return Number.isFinite(value) && value !== 0 ? value : 0;
}

/** Equal monthly instalment for `principal` over `months` at `annualRatePct`. */
export function annuityPayment(principal: number, annualRatePct: number, months: number): number {
  if (!(principal > 0) || !(months > 0)) return 0;
  const r = monthlyRateOf(annualRatePct);
  if (!(r > 0)) return principal / months;
  const discount = -Math.expm1(-months * Math.log1p(r));
  return finite((principal * r) / discount);
}

/**
 * Reverse of `annuityPayment`: the principal a monthly budget repays.
 *   P = M × (1 − (1 + r)^(−n)) / r,   or P = M × n with no interest.
 */
export function principalFromPayment(payment: number, annualRatePct: number, months: number): number {
  if (!(payment > 0) || !(months > 0)) return 0;
  const r = monthlyRateOf(annualRatePct);
  if (!(r > 0)) return payment * months;
  return finite((payment * -Math.expm1(-months * Math.log1p(r))) / r);
}

/** Outstanding balance after `paidMonths` regular instalments of a standard loan. */
export function remainingBalance(
  principal: number,
  annualRatePct: number,
  months: number,
  paidMonths: number,
): number {
  if (!(principal > 0) || !(months > 0)) return 0;
  const k = Math.min(Math.max(0, paidMonths), months);
  if (k >= months) return 0;
  const r = monthlyRateOf(annualRatePct);
  if (!(r > 0)) return principal * (1 - k / months);
  const payment = annuityPayment(principal, annualRatePct, months);
  const growth = Math.expm1(k * Math.log1p(r)); // (1+r)^k − 1
  return Math.max(0, finite(principal * (1 + growth) - (payment * growth) / r));
}
