import React from 'react';
import { useTranslation } from 'react-i18next';
import NumberField from './NumberField';
import ChipGroup from './ChipGroup';
import BasisToggle from './BasisToggle';
import type { FinancingForm } from '../../hooks/useFinancingForm';
import type { EurFormatter } from '../../hooks/useEurFormat';
import type { MortgageResult } from '../../../domain/mortgage';
import { parseLocaleNumber } from '../../../domain/numberParsing';

const QUICK_PCT = [0, 10, 15, 20, 25, 30, 50, 100] as const;

interface DownPaymentFieldProps {
  form: FinancingForm;
  fmt: EurFormatter;
  result: MortgageResult | null;
}

/** Own money as % or €: one value, two views that stay in step. */
const DownPaymentField: React.FC<DownPaymentFieldProps> = ({ form, fmt, result }) => {
  const { t } = useTranslation('calculators');
  const { values, validation } = form;
  const typed = parseLocaleNumber(values.down, 'amount');
  const selectedPct = values.downBasis === 'percent' && typed !== null ? typed : null;
  const error = validation.ok === false ? validation.errors.down : undefined;
  const pct = result ? result.downPaymentPct : null;

  let fact: string | null = null;
  if (result && result.principal === 0) fact = t('financing.down.noLoan', { defaultValue: 'No bank loan required.' });
  else if (result && result.downPayment === 0) {
    fact = t('financing.down.zero', { defaultValue: 'Some lenders may require you to pay part of the price yourself or to offer additional collateral.' });
  } else if (pct !== null) fact = t('financing.down.share', { pct: fmt.pct(pct), defaultValue: 'You pay {{pct}} of the property price yourself.' });

  return (
    <div className="space-y-2.5">
      <NumberField
        label={t('financing.down.label', { defaultValue: 'Your own money (down payment)' })}
        hint={t('financing.down.hint', { defaultValue: 'The amount you pay yourself, without borrowing from the bank.' })}
        value={values.down}
        onChange={(down) => form.set({ down })}
        error={error}
        suffix={values.downBasis === 'percent' ? '%' : '€'}
        icon="moneybag"
        aside={<BasisToggle basis={values.downBasis} onChange={form.setDownBasis} />}
        display={values.downBasis === 'amount' ? fmt.groupedInput : undefined}
      />
      <ChipGroup
        label={t('financing.down.quick', { defaultValue: 'Quick selection of own money' })}
        options={QUICK_PCT.map((p) => ({ value: p, label: `${p}%` }))}
        selected={selectedPct}
        onSelect={form.setDownPct}
        columns="grid-cols-4 @md:grid-cols-8"
      />
      {result && (
        <p className="text-sm leading-snug text-neutral-700" aria-live="polite">
          <span className="font-bold tabular-nums text-neutral-900">
            {values.downBasis === 'percent' ? fmt.eur(result.downPayment) : fmt.pct(result.downPaymentPct)}
          </span>
          {fact && <span> · {fact}</span>}
        </p>
      )}
    </div>
  );
};

export default DownPaymentField;
