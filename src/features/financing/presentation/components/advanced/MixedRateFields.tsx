import React from 'react';
import { useTranslation } from 'react-i18next';
import ChipGroup from '../inputs/ChipGroup';
import NumberField from '../inputs/NumberField';
import Figure, { Note } from './Figure';
import { remainingBalance } from '../../../domain/loanMath';
import { validateRate } from '../../../domain/validation';
import type { PanelProps } from './panelTypes';
import type { RateForm } from '../../hooks/useAdvancedSettings';

const FIXED_YEARS = [1, 3, 5, 7, 10, 15] as const;

type Mixed = Extract<RateForm, { kind: 'mixed' }>;

const MixedRateFields: React.FC<PanelProps & { rate: Mixed }> = ({ model, fmt, advanced, rate }) => {
  const { t } = useTranslation('calculators');
  const loanYears = model.input.months / 12;
  const later = validateRate(rate.laterRate);
  const coversAll = rate.fixedYears >= loanYears;
  const fixedMonths = rate.fixedYears * 12;
  const balance = remainingBalance(model.totals.financedPrincipal, model.input.annualRatePct, model.input.months, fixedMonths);
  return (
    <div className="space-y-3">
      <div>
        <p className="mb-1.5 text-sm font-semibold text-neutral-800">{t('financing.structure.fixedFor', { defaultValue: 'Initial fixed period' })}</p>
        <ChipGroup
          label={t('financing.structure.fixedFor', { defaultValue: 'Initial fixed period' })}
          options={FIXED_YEARS.filter((y) => y <= loanYears).map((y) => ({ value: y, label: t('financing.term.nYears', { count: y, defaultValue: '{{count}} years' }) }))}
          selected={rate.fixedYears}
          onSelect={(fixedYears) => advanced.setRate({ ...rate, fixedYears })}
        />
      </div>
      {coversAll ? (
        <Note>{t('financing.structure.coversAll', { defaultValue: 'The fixed period covers the whole loan, so it is calculated as a fixed-rate loan.' })}</Note>
      ) : (
        <>
          <NumberField
            label={t('financing.structure.laterRate', { defaultValue: 'Assumed annual rate after the fixed period (%)' })}
            value={rate.laterRate}
            onChange={(laterRate) => advanced.setRate({ ...rate, laterRate })}
            error={rate.laterRate.trim() !== '' && later.ok === false ? later.error : undefined}
            suffix="%"
          />
          {later.ok && (
            <dl className="divide-y divide-neutral-100">
              <Figure label={t('financing.structure.initialPayment', { defaultValue: 'Payment during the fixed period' })} value={fmt.eur2(model.totals.monthlyPayment)} />
              <Figure label={t('financing.structure.balanceAt', { count: rate.fixedYears, defaultValue: 'Loan still owed after {{count}} years' })} value={fmt.eur2(balance)} />
              <Figure label={t('financing.structure.laterPayment', { defaultValue: 'Estimated payment afterwards' })} value={fmt.eur2(model.totals.laterMonthlyPayment ?? 0)} strong />
              <Figure label={t('financing.breakdown.interest', { defaultValue: 'Total interest' })} value={fmt.eur(model.totals.totalInterest)} />
            </dl>
          )}
          <Note>{t('financing.structure.assumption', { defaultValue: 'The rate after the fixed period is your assumption, not a prediction. The new payment is calculated from the loan still owed and the remaining years.' })}</Note>
        </>
      )}
    </div>
  );
};

export default MixedRateFields;
