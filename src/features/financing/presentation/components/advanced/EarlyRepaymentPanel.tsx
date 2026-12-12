import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import NumberField from '../inputs/NumberField';
import ChipGroup from '../inputs/ChipGroup';
import EarlyRepaymentResults from './EarlyRepaymentResults';
import { Note } from './Figure';
import { extrasFromForm, type ExtrasForm } from '../../../domain/advancedForms';
import { compareEarlyRepayment } from '../../../domain/earlyRepayment';
import type { ExtraStrategy } from '../../../domain/amortization';
import type { PanelProps } from './panelTypes';

const FIELDS: Array<{ key: keyof Omit<ExtrasForm, 'strategy'>; label: string; suffix: string }> = [
  { key: 'monthly', label: 'Extra every month', suffix: '€' },
  { key: 'annual', label: 'Extra once a year', suffix: '€' },
  { key: 'oneTime', label: 'One-time repayment', suffix: '€' },
  { key: 'oneTimeYear', label: 'In year', suffix: '' },
  { key: 'feePct', label: 'Early repayment fee (% of the amount repaid early)', suffix: '%' },
];

/** "What if I repay the loan faster?" Both strategies side by side. */
const EarlyRepaymentPanel: React.FC<PanelProps> = ({ model, fmt, advanced }) => {
  const { t } = useTranslation('calculators');
  const { extras, setExtras } = advanced;
  const parsed = useMemo(() => extrasFromForm(extras, model.input.months), [extras, model.input.months]);
  const comparison = useMemo(() => {
    if (parsed.ok === false || !parsed.any) return null;
    const { strategy: _ignored, ...rest } = parsed.value;
    return compareEarlyRepayment(model.totals.financedPrincipal, model.input.months, model.segments, rest);
  }, [parsed, model]);
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {FIELDS.map((f) => (
          <NumberField
            key={f.key}
            label={t(`financing.early.${f.key}`, { defaultValue: f.label })}
            value={extras[f.key]}
            onChange={(v) => setExtras({ ...extras, [f.key]: v })}
            error={parsed.ok === false ? parsed.errors[f.key] : undefined}
            suffix={f.suffix || undefined}
            inputMode={f.key === 'oneTimeYear' ? 'numeric' : 'decimal'}
          />
        ))}
      </div>
      <div>
        <p className="mb-1.5 text-sm font-semibold text-neutral-800">{t('financing.early.strategy', { defaultValue: 'After an extra payment, I want to…' })}</p>
        <ChipGroup<ExtraStrategy>
          label={t('financing.early.strategy', { defaultValue: 'After an extra payment, I want to…' })}
          selected={extras.strategy}
          onSelect={(strategy) => setExtras({ ...extras, strategy })}
          options={[
            { value: 'reduceTerm', label: t('financing.early.reduceTerm', { defaultValue: 'Keep the payment, finish sooner' }) },
            { value: 'reducePayment', label: t('financing.early.reducePayment', { defaultValue: 'Keep the period, pay less each month' }) },
          ]}
        />
      </div>
      {comparison && <EarlyRepaymentResults comparison={comparison} fmt={fmt} selected={extras.strategy} />}
      <Note>{t('financing.early.disclaimer', { defaultValue: 'Early repayment is not free under every contract or in every country. Check the fee and conditions in your loan agreement. This is a simulation.' })}</Note>
    </div>
  );
};

export default EarlyRepaymentPanel;
