import React from 'react';
import { useTranslation } from 'react-i18next';
import NumberField from '../inputs/NumberField';
import Figure, { Note } from './Figure';
import { validateRate } from '../../../domain/validation';
import type { ReferenceRate } from '../../../domain/rateStructure';
import type { PanelProps } from './panelTypes';
import type { RateForm } from '../../hooks/useAdvancedSettings';
import { GLASS_FIELD, GLASS_FIELD_OK } from '../glassStyles';

type Variable = Extract<RateForm, { kind: 'variable' }>;
const REFERENCES: ReferenceRate[] = ['EURIBOR_3M', 'EURIBOR_6M', 'EURIBOR_12M', 'OTHER'];

/** Reference rate + bank margin, both typed in by the user. No live rates. */
const VariableRateFields: React.FC<PanelProps & { rate: Variable }> = ({ fmt, form, advanced, rate }) => {
  const { t } = useTranslation('calculators');
  const ref = validateRate(rate.referenceRate);
  const margin = validateRate(rate.margin);
  const total = ref.ok && margin.ok ? ref.value + margin.value : null;
  const refLabel = (r: ReferenceRate) => r === 'OTHER'
    ? t('financing.structure.otherRef', { defaultValue: 'Other bank reference rate' })
    : t('financing.structure.euribor', { months: r.replace('EURIBOR_', '').replace('M', ''), defaultValue: 'EURIBOR {{months}} months' });
  return (
    <div className="space-y-3">
      <label className="block text-sm font-semibold text-neutral-800">
        {t('financing.structure.reference', { defaultValue: 'Reference rate' })}
        <select
          value={rate.reference}
          onChange={(e) => advanced.setRate({ ...rate, reference: e.target.value as ReferenceRate })}
          className={`mt-1 block w-full min-h-[44px] ${GLASS_FIELD} ${GLASS_FIELD_OK}`}
        >
          {REFERENCES.map((r) => <option key={r} value={r}>{refLabel(r)}</option>)}
        </select>
      </label>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <NumberField
          label={t('financing.structure.refValue', { defaultValue: 'Reference rate you entered (%)' })}
          value={rate.referenceRate}
          onChange={(referenceRate) => advanced.setRate({ ...rate, referenceRate })}
          error={rate.referenceRate.trim() !== '' && ref.ok === false ? ref.error : undefined}
          suffix="%"
        />
        <NumberField
          label={t('financing.structure.margin', { defaultValue: 'Fixed bank margin (%)' })}
          value={rate.margin}
          onChange={(m) => advanced.setRate({ ...rate, margin: m })}
          error={rate.margin.trim() !== '' && margin.ok === false ? margin.error : undefined}
          suffix="%"
        />
      </div>
      {total !== null && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <dl className="flex-1"><Figure label={t('financing.structure.resulting', { defaultValue: 'Resulting annual rate' })} value={fmt.pct(total)} strong /></dl>
          <button
            type="button"
            onClick={() => form.set({ rate: fmt.num(total, 4) })}
            className="min-h-[44px] rounded-2xl bg-gradient-to-b from-[#2f6fe0] to-primary px-4 text-sm font-semibold text-white shadow-[0_4px_14px_rgba(2,82,205,0.3)] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            {t('financing.structure.apply', { rate: fmt.pct(total), defaultValue: 'Use {{rate}} in the calculator' })}
          </button>
        </div>
      )}
      <Note>{t('financing.structure.variableNote', { defaultValue: 'Not every bank uses EURIBOR. The reference rate here is the one you entered, not a live value, and future changes are not guaranteed. The calculation assumes it stays the same.' })}</Note>
    </div>
  );
};

export default VariableRateFields;
