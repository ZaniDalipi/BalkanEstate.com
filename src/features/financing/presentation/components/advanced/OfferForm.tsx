import React from 'react';
import { useTranslation } from 'react-i18next';
import NumberField from '../inputs/NumberField';
import type { OfferField, OfferFormValues } from '../../../domain/offerForm';
import type { FieldError } from '../../../domain/validation';

const NUMBER_FIELDS: Array<{ key: OfferField; label: string; suffix: string }> = [
  { key: 'loanAmount', label: 'Loan amount', suffix: '€' },
  { key: 'years', label: 'Repayment period (years)', suffix: '' },
  { key: 'initialRate', label: 'Initial nominal interest rate', suffix: '%' },
  { key: 'fixedYears', label: 'Fixed interest period (years)', suffix: '' },
  { key: 'laterRate', label: 'Assumed rate after the fixed period (optional)', suffix: '%' },
  { key: 'aprc', label: 'APRC stated by the bank (optional)', suffix: '%' },
  { key: 'upfrontFees', label: 'Upfront fees', suffix: '€' },
  { key: 'monthlyFees', label: 'Monthly fees', suffix: '€' },
  { key: 'annualInsurance', label: 'Insurance per year', suffix: '€' },
];

interface OfferFormProps {
  index: number;
  values: OfferFormValues;
  errors: Partial<Record<OfferField, FieldError>>;
  onChange: (v: OfferFormValues) => void;
  onRemove?: () => void;
}

const OfferForm: React.FC<OfferFormProps> = ({ index, values, errors, onChange, onRemove }) => {
  const { t } = useTranslation('calculators');
  const title = t('financing.offers.offerN', { n: index + 1, defaultValue: 'Offer {{n}}' });
  const textClass = 'mt-1 block w-full min-h-[44px] rounded-xl border border-neutral-300 bg-white px-3 text-base text-neutral-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/30';
  return (
    <fieldset className="space-y-2.5 rounded-2xl border border-neutral-200 bg-white/80 p-3">
      <legend className="px-1 text-sm font-bold text-neutral-900">
        {title} <span className="font-normal text-neutral-600">· {t('financing.offers.userEntered', { defaultValue: 'entered by you' })}</span>
      </legend>
      <label className="block text-sm font-semibold text-neutral-800">
        {t('financing.offers.bankName', { defaultValue: 'Bank name' })}
        <input type="text" value={values.bankName} onChange={(e) => onChange({ ...values, bankName: e.target.value })} className={textClass} />
      </label>
      {NUMBER_FIELDS.map((f) => (
        <NumberField
          key={f.key}
          label={t(`financing.offers.fields.${f.key}`, { defaultValue: f.label })}
          value={values[f.key]}
          onChange={(v) => onChange({ ...values, [f.key]: v })}
          error={errors[f.key]}
          suffix={f.suffix || undefined}
          inputMode={f.key === 'years' || f.key === 'fixedYears' ? 'numeric' : 'decimal'}
        />
      ))}
      <label className="block text-sm font-semibold text-neutral-800">
        {t('financing.offers.earlyTerms', { defaultValue: 'Early repayment conditions' })}
        <input type="text" value={values.earlyRepaymentTerms} onChange={(e) => onChange({ ...values, earlyRepaymentTerms: e.target.value })} className={textClass} />
      </label>
      {onRemove && (
        <button type="button" onClick={onRemove} className="min-h-[44px] rounded-full px-3 text-sm font-semibold text-red-700 hover:bg-red-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-300">
          {t('financing.offers.remove', { name: title, defaultValue: 'Remove {{name}}' })}
        </button>
      )}
    </fieldset>
  );
};

export default OfferForm;
