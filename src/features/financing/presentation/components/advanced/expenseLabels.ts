import type { ExpenseId, ExpenseTiming } from '../../../domain/expenses';

export const EXPENSE_LABELS: Record<ExpenseId, string> = {
  transferTax: 'Property transfer tax',
  vat: 'VAT, where applicable',
  notary: 'Notary fees',
  legal: 'Legal fees',
  agency: 'Agency commission',
  propertyRegistration: 'Property registration',
  mortgageRegistration: 'Mortgage registration',
  bankProcessing: 'Bank processing fee',
  valuation: 'Property valuation',
  propertyInsurance: 'Property insurance',
  lifeInsurance: 'Life insurance',
  renovation: 'Renovation and furnishing',
  other: 'Other expenses',
};

export const TIMING_LABELS: Record<ExpenseTiming, string> = {
  upfront: 'Paid once, upfront',
  financed: 'Added to the loan',
  monthly: 'Every month',
  annual: 'Every year',
};
