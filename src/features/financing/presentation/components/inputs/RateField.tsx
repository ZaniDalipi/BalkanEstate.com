import React from 'react';
import { useTranslation } from 'react-i18next';
import NumberField from './NumberField';
import type { FinancingForm } from '../../hooks/useFinancingForm';
import { ILLUSTRATIVE_RATE_PCT } from '../../hooks/useFinancingForm';
import { parseLocaleNumber } from '../../../domain/numberParsing';

const RateField: React.FC<{ form: FinancingForm }> = ({ form }) => {
  const { t } = useTranslation('calculators');
  const error = form.validation.ok === false ? form.validation.errors.rate : undefined;
  const isIllustrative = parseLocaleNumber(form.values.rate, 'rate') === ILLUSTRATIVE_RATE_PCT;
  return (
    <div className="space-y-1.5">
      <NumberField
        label={t('financing.rate.label', { defaultValue: 'Annual bank interest rate (%)' })}
        hint={t('financing.rate.hint', { defaultValue: 'The annual percentage the bank charges for lending you money.' })}
        value={form.values.rate}
        onChange={(rate) => form.set({ rate })}
        error={error}
        suffix="%"
        icon="landmark"
      />
      <p className="flex items-start gap-1.5 text-xs leading-relaxed text-neutral-600">
        {isIllustrative
          ? t('financing.rate.illustrative', { defaultValue: 'Illustrative rate, not a market figure. Enter the annual interest rate offered by your bank.' })
          : t('financing.rate.enterBank', { defaultValue: 'Enter the annual interest rate offered by your bank.' })}
      </p>
    </div>
  );
};

export default RateField;
