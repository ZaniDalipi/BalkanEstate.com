import React from 'react';
import { useTranslation } from 'react-i18next';
import type { DownPaymentBasis } from '../../../domain/validation';
import { SEGMENT_OFF, SEGMENT_ON, SEGMENT_OPTION, SEGMENT_TRACK } from '../glassStyles';

/** % / € switch for the own-money field. */
const BasisToggle: React.FC<{ basis: DownPaymentBasis; onChange: (b: DownPaymentBasis) => void }> = ({ basis, onChange }) => {
  const { t } = useTranslation('calculators');
  const options: Array<{ value: DownPaymentBasis; label: string; name: string }> = [
    { value: 'percent', label: '%', name: t('financing.down.asPercent', { defaultValue: 'Enter as a percentage' }) },
    { value: 'amount', label: '€', name: t('financing.down.asAmount', { defaultValue: 'Enter as an amount in euros' }) },
  ];
  return (
    <div role="group" aria-label={t('financing.down.unit', { defaultValue: 'Unit for your own money' })} className={`${SEGMENT_TRACK} flex flex-shrink-0 gap-1`}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={basis === o.value}
          aria-label={o.name}
          onClick={() => onChange(o.value)}
          className={`${SEGMENT_OPTION} text-base font-bold ${basis === o.value ? SEGMENT_ON : SEGMENT_OFF}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
};

export default BasisToggle;
