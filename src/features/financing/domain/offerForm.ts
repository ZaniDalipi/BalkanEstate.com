import { optionalAmount } from './advancedForms';
import { parseLocaleNumber } from './numberParsing';
import { LIMITS, validatePrice, validateRate, validateYears, type FieldError } from './validation';
import type { BankOffer } from './offers';

/** One manually entered offer, as typed. */
export interface OfferFormValues {
  id: string;
  bankName: string;
  loanAmount: string;
  years: string;
  initialRate: string;
  fixedYears: string;
  laterRate: string;
  aprc: string;
  upfrontFees: string;
  monthlyFees: string;
  annualInsurance: string;
  earlyRepaymentTerms: string;
}

export type OfferField = Exclude<keyof OfferFormValues, 'id' | 'bankName' | 'earlyRepaymentTerms'>;
export const MAX_OFFERS = 3;

export function blankOffer(id: string, loan: string, years: string, rate: string): OfferFormValues {
  return {
    id, bankName: '', loanAmount: loan, years, initialRate: rate, fixedYears: years, laterRate: '', aprc: '',
    upfrontFees: '', monthlyFees: '', annualInsurance: '', earlyRepaymentTerms: '',
  };
}

export function offerFromForm(f: OfferFormValues): { ok: true; value: BankOffer } | { ok: false; errors: Partial<Record<OfferField, FieldError>> } {
  const errors: Partial<Record<OfferField, FieldError>> = {};
  const loan = validatePrice(f.loanAmount);
  const years = validateYears(f.years);
  const initial = validateRate(f.initialRate);
  const fixed = parseLocaleNumber(f.fixedYears, 'integer');
  const later = f.laterRate.trim() === '' ? null : validateRate(f.laterRate);
  const aprc = f.aprc.trim() === '' ? null : validateRate(f.aprc);
  const up = optionalAmount(f.upfrontFees);
  const monthly = optionalAmount(f.monthlyFees);
  const insurance = optionalAmount(f.annualInsurance);
  if (loan.ok === false) errors.loanAmount = loan.error;
  if (years.ok === false) errors.years = years.error;
  if (initial.ok === false) errors.initialRate = initial.error;
  if (fixed === null || !Number.isInteger(fixed) || fixed < 0 || fixed > LIMITS.maxYears) errors.fixedYears = 'yearsRange';
  if (later && later.ok === false) errors.laterRate = later.error;
  if (aprc && aprc.ok === false) errors.aprc = aprc.error;
  if (up.ok === false) errors.upfrontFees = up.error;
  if (monthly.ok === false) errors.monthlyFees = monthly.error;
  if (insurance.ok === false) errors.annualInsurance = insurance.error;
  if (Object.keys(errors).length > 0 || !(loan.ok && years.ok && initial.ok && up.ok && monthly.ok && insurance.ok)) {
    return { ok: false, errors };
  }
  return {
    ok: true,
    value: {
      id: f.id, bankName: f.bankName.trim(), loanAmount: loan.value, years: years.value, initialRatePct: initial.value,
      fixedYears: fixed ?? years.value, laterRatePct: later && later.ok ? later.value : null,
      aprcPct: aprc && aprc.ok ? aprc.value : null, upfrontFees: up.value, monthlyFees: monthly.value,
      annualInsurance: insurance.value, earlyRepaymentTerms: f.earlyRepaymentTerms.trim(),
    },
  };
}
