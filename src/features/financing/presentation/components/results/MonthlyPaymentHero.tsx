import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { FinancingModel } from '../../hooks/useFinancingModel';
import type { EurFormatter } from '../../hooks/useEurFormat';
import { GLASS_CARD } from '../glassStyles';

const HERO = `${GLASS_CARD} relative overflow-hidden px-4 py-6 text-center bg-gradient-to-b from-white/80 via-sky-50/60 to-white/50`;

/** The headline: what the buyer pays the bank every month. */
const MonthlyPaymentHero: React.FC<{ model: FinancingModel; fmt: EurFormatter }> = ({ model, fmt }) => {
  const { t } = useTranslation('calculators');
  const { totals, result, segments, expenses } = model;
  const years = result.months / 12;
  const title = t('financing.hero.title', { defaultValue: 'Your estimated monthly payment' });
  if (totals.financedPrincipal === 0) {
    return (
      <div className={HERO}>
        <SoftIcon name="check" className="mx-auto h-12 w-12" />
        <p className="mt-2 text-sm font-semibold text-neutral-600">{title}</p>
        <p className="mt-1 text-2xl font-extrabold text-emerald-700">{t('financing.down.noLoan', { defaultValue: 'No bank loan required.' })}</p>
      </div>
    );
  }
  const change = segments[1];
  return (
    <div className={HERO} aria-live="polite">
      <SoftIcon name="cash" className="mx-auto h-12 w-12" />
      <p className="mt-2 text-sm font-semibold uppercase tracking-wide text-neutral-600">{title}</p>
      <p className="mt-1 whitespace-nowrap text-[clamp(2.75rem,14cqw,4rem)] font-extrabold leading-none tracking-tight text-primary tabular-nums">
        {fmt.eur(totals.monthlyPayment)}
      </p>
      <p className="mt-2 text-base font-medium text-neutral-800">
        {t('financing.hero.every', { count: years, defaultValue: 'Every month for {{count}} years' })}
      </p>
      <p className="mt-0.5 text-sm text-neutral-600">
        {t('financing.hero.payments', { count: result.months, defaultValue: '{{count}} monthly payments' })}
        {' · '}
        <span className="whitespace-nowrap">{t('financing.hero.exact', { amount: fmt.eur2(totals.monthlyPayment), defaultValue: 'exactly {{amount}}' })}</span>
      </p>
      {change && totals.laterMonthlyPayment !== null && (
        <p className="mt-3 inline-block rounded-xl bg-amber-50/90 px-3 py-1.5 text-sm text-amber-900 ring-1 ring-amber-200/70">
          {t('financing.hero.later', {
            year: Math.floor((change.fromMonth - 1) / 12) + 1,
            amount: fmt.eur2(totals.laterMonthlyPayment),
            defaultValue: 'From year {{year}}: about {{amount}} at your assumed rate',
          })}
        </p>
      )}
      {expenses.monthlyEquivalent > 0 && (
        <p className="mt-2 text-sm text-neutral-700">
          {t('financing.hero.withRecurring', {
            amount: fmt.eur2(totals.monthlyHousingPayment),
            defaultValue: 'With the recurring costs you entered: {{amount}} per month',
          })}
        </p>
      )}
    </div>
  );
};

export default MonthlyPaymentHero;
