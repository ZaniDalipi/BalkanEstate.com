import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import ChipGroup from '../inputs/ChipGroup';
import NumberField from '../inputs/NumberField';
import AffordabilityResults from './AffordabilityResults';
import { Note } from './Figure';
import { DTI_OPTIONS, computeAffordability } from '../../../domain/affordability';
import { optionalAmount } from '../../../domain/advancedForms';
import type { PanelProps } from './panelTypes';

const FIELDS = ['netIncome', 'otherIncome', 'existingLoans', 'otherDebts', 'livingExpenses', 'savingsTarget', 'ownMoney'] as const;
type Field = (typeof FIELDS)[number];

const LABELS: Record<Field, string> = {
  netIncome: 'Monthly take-home household income',
  otherIncome: 'Other reliable monthly income',
  existingLoans: 'Existing loan instalments per month',
  otherDebts: 'Other recurring debt payments per month',
  livingExpenses: 'Estimated monthly living expenses',
  savingsTarget: 'Monthly savings target (optional)',
  ownMoney: 'Own money you have available',
};

/**
 * "Does this monthly payment fit your budget?" Income and debts stay in this
 * panel: never saved, shared or sent anywhere.
 */
const AffordabilityPanel: React.FC<PanelProps> = ({ model, fmt }) => {
  const { t } = useTranslation('calculators');
  const [form, setForm] = useState<Record<Field, string>>(() => ({
    netIncome: '', otherIncome: '', existingLoans: '', otherDebts: '', livingExpenses: '', savingsTarget: '',
    ownMoney: fmt.num(Math.round(model.result.downPayment)),
  }));
  const [ratio, setRatio] = useState<number>(35);
  const parsed = FIELDS.map((f) => [f, optionalAmount(form[f])] as const);
  const errors = Object.fromEntries(parsed.filter(([, p]) => p.ok === false).map(([f, p]) => [f, p.ok === false ? p.error : undefined]));
  const v = Object.fromEntries(parsed.map(([f, p]) => [f, p.ok ? p.value : 0])) as Record<Field, number>;
  const result = computeAffordability({
    ...v, availableOwnMoney: v.ownMoney, mortgagePayment: model.totals.monthlyPayment, maxDebtRatioPct: ratio,
    annualRatePct: model.input.annualRatePct, months: model.input.months,
  });
  return (
    <div className="space-y-3">
      <Note>{t('financing.afford.privacy', { defaultValue: 'What you enter here stays on this page. It is not saved, shared or sent anywhere.' })}</Note>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {FIELDS.map((f) => (
          <NumberField
            key={f}
            label={t(`financing.afford.${f}`, { defaultValue: LABELS[f] })}
            value={form[f]}
            onChange={(val) => setForm((s) => ({ ...s, [f]: val }))}
            error={errors[f]}
            suffix="€"
          />
        ))}
      </div>
      <div>
        <p className="text-sm font-semibold text-neutral-800">{t('financing.afford.ratio', { defaultValue: 'Maximum share of income for all debt payments' })}</p>
        <p className="mb-1.5 text-xs text-neutral-700">{t('financing.afford.ratioHint', { defaultValue: 'A budgeting assumption you choose for this simulation, not a bank rule.' })}</p>
        <ChipGroup<number> label={t('financing.afford.ratio', { defaultValue: 'Maximum share of income for all debt payments' })} options={DTI_OPTIONS.map((p) => ({ value: p, label: `${p}%` }))} selected={ratio} onSelect={setRatio} />
      </div>
      {result.combinedIncome > 0
        ? <AffordabilityResults result={result} fmt={fmt} />
        : <p className="text-sm text-neutral-700">{t('financing.afford.needIncome', { defaultValue: 'Enter your monthly household income to compare it with the payment.' })}</p>}
      <Note>{t('financing.afford.disclaimer', { defaultValue: 'Illustrative affordability estimate for education only. It is not a credit assessment and says nothing about whether a bank will lend to you.' })}</Note>
    </div>
  );
};

export default AffordabilityPanel;
