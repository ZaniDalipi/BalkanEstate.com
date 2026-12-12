import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import ChipGroup from '../inputs/ChipGroup';
import NumberField from '../inputs/NumberField';
import Figure, { Note } from './Figure';
import PaymentBars from './PaymentBars';
import { stressTest } from '../../../domain/stressTest';
import { validateRate } from '../../../domain/validation';
import type { PanelProps } from './panelTypes';

type Step = 0 | 1 | 2 | 3 | 'custom';
const AFTER_YEARS = [0, 1, 3, 5, 7, 10] as const;

/** "What happens if interest rates increase?" — a simulation, not a forecast. */
const StressTestPanel: React.FC<PanelProps> = ({ model, fmt, advanced }) => {
  const { t } = useTranslation('calculators');
  const [step, setStep] = useState<Step>(1);
  const [custom, setCustom] = useState('');
  const fixedYears = advanced.rate.kind === 'mixed' ? advanced.rate.fixedYears : 0;
  const [afterYears, setAfterYears] = useState<number>(fixedYears);
  const loanYears = model.input.months / 12;
  const customRate = validateRate(custom);
  const delta = step === 'custom' ? (customRate.ok ? customRate.value : null) : step;
  const r = delta === null ? null : stressTest({
    principal: model.totals.financedPrincipal, annualRatePct: model.input.annualRatePct,
    months: model.input.months, deltaPct: delta, afterMonths: Math.min(afterYears, loanYears - 1) * 12,
  });
  const pp = t('financing.stress.pp', { defaultValue: 'pp' });
  return (
    <div className="space-y-3">
      <ChipGroup<Step>
        label={t('financing.stress.scenario', { defaultValue: 'Rate scenario' })}
        selected={step}
        onSelect={setStep}
        options={[
          { value: 0, label: t('financing.stress.current', { defaultValue: 'Current rate' }) },
          { value: 1, label: `+1 ${pp}` }, { value: 2, label: `+2 ${pp}` }, { value: 3, label: `+3 ${pp}` },
          { value: 'custom', label: t('financing.stress.custom', { defaultValue: 'Custom' }) },
        ]}
      />
      {step === 'custom' && (
        <NumberField
          label={t('financing.stress.customLabel', { defaultValue: 'Rate increase in percentage points' })}
          value={custom}
          onChange={setCustom}
          error={custom.trim() !== '' && customRate.ok === false ? customRate.error : undefined}
          suffix={pp}
        />
      )}
      <div>
        <p className="mb-1.5 text-sm font-semibold text-neutral-800">{t('financing.stress.when', { defaultValue: 'When does the new rate apply?' })}</p>
        <ChipGroup<number>
          label={t('financing.stress.when', { defaultValue: 'When does the new rate apply?' })}
          selected={afterYears}
          onSelect={setAfterYears}
          options={AFTER_YEARS.filter((y) => y < loanYears).map((y) => ({
            value: y,
            label: y === 0
              ? t('financing.stress.fromStart', { defaultValue: 'From the first payment' })
              : t('financing.stress.after', { count: y, defaultValue: 'After {{count}} years' }),
          }))}
        />
      </div>
      {r && (
        <>
          <PaymentBars before={r.originalPayment} after={r.simulatedPayment} fmt={fmt} />
          <dl className="divide-y divide-neutral-100">
            <Figure label={t('financing.stress.original', { defaultValue: 'Monthly payment at your rate' })} value={fmt.eur2(r.originalPayment)} />
            <Figure label={t('financing.stress.simulated', { defaultValue: 'Simulated monthly payment' })} value={fmt.eur2(r.simulatedPayment)} strong />
            <Figure label={t('financing.stress.monthly', { defaultValue: 'Monthly increase' })} value={fmt.eur2(r.monthlyIncrease)} />
            <Figure label={t('financing.stress.annual', { defaultValue: 'Yearly increase' })} value={fmt.eur(r.annualIncrease)} />
            <Figure label={t('financing.stress.extraInterest', { defaultValue: 'Additional interest in this simulation' })} value={fmt.eur(r.additionalInterest)} />
          </dl>
          {afterYears > 0 && (
            <Note>{t('financing.stress.afterNote', { balance: fmt.eur(r.balanceAtChange), count: r.remainingMonths / 12, defaultValue: 'The new rate is applied to the {{balance}} still owed, over the remaining {{count}} years.' })}</Note>
          )}
        </>
      )}
      <Note>{t('financing.stress.disclaimer', { defaultValue: 'This is a simulation of possible rate changes, not a forecast. Future variable interest rates are not guaranteed.' })}</Note>
    </div>
  );
};

export default StressTestPanel;
