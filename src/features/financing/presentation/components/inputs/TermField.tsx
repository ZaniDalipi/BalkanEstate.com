import React from 'react';
import { useTranslation } from 'react-i18next';
import NumberField from './NumberField';
import ChipGroup from './ChipGroup';
import type { FinancingForm } from '../../hooks/useFinancingForm';
import { parseLocaleNumber } from '../../../domain/numberParsing';

const QUICK_YEARS = [5, 10, 15, 20, 25, 30] as const;

const TermField: React.FC<{ form: FinancingForm }> = ({ form }) => {
  const { t } = useTranslation('calculators');
  const years = parseLocaleNumber(form.values.years, 'integer');
  const error = form.validation.ok === false ? form.validation.errors.years : undefined;
  const yrs = t('financing.term.yearsShort', { defaultValue: 'yrs' });
  return (
    <div className="space-y-2.5">
      <NumberField
        label={t('financing.term.label', { defaultValue: 'How many years will you repay the loan?' })}
        value={form.values.years}
        onChange={(v) => form.set({ years: v })}
        error={error}
        inputMode="numeric"
        icon="calendar"
        suffix={t('financing.term.years', { defaultValue: 'years' })}
      />
      <ChipGroup
        label={t('financing.term.quick', { defaultValue: 'Quick selection of repayment period' })}
        options={QUICK_YEARS.map((y) => ({ value: y, label: `${y} ${yrs}` }))}
        selected={years}
        onSelect={form.setYears}
        columns="grid-cols-3 @sm:grid-cols-6"
      />
      {years !== null && years > 30 && years <= 40 && (
        <p className="text-xs text-neutral-700">
          {t('financing.term.long', { defaultValue: 'Periods over 30 years are shown for simulation. Not every bank offers them.' })}
        </p>
      )}
    </div>
  );
};

export default TermField;
