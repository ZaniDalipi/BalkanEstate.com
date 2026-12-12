export type OptionId = 'compare' | 'afford' | 'structure' | 'stress' | 'costs' | 'early' | 'offers' | 'schedule' | 'aprc';

/** English defaults; translations live in calculators.json → financing.options. */
export const OPTION_TEXT: Record<OptionId, { title: string; subtitle: string }> = {
  compare: { title: 'Compare repayment periods', subtitle: 'See the difference between 10, 15, 20, 25 and 30 years.' },
  afford: { title: 'Does this payment fit your budget?', subtitle: 'Compare the payment with your household budget.' },
  structure: { title: 'Fixed or variable interest?', subtitle: 'Fixed, fixed then variable, or reference rate plus margin.' },
  stress: { title: 'What happens if interest rates increase?', subtitle: 'Understand possible future monthly payments.' },
  costs: { title: 'What other costs should I consider?', subtitle: 'Taxes, notary fees, insurance and more.' },
  early: { title: 'What if I repay the loan faster?', subtitle: 'Calculate possible interest savings.' },
  offers: { title: 'Compare bank offers', subtitle: 'Put up to three offers side by side.' },
  schedule: { title: 'Full repayment schedule', subtitle: 'See where every monthly payment goes.' },
  aprc: { title: 'Interest rate or APRC?', subtitle: 'What the two percentages in an offer mean.' },
};
